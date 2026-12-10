"""IST market-hours calendar for NSE cash sessions (#132).

NSE cash market: 09:15–15:30 IST, Mon–Fri, excluding configurable holidays.
Pure stdlib (`zoneinfo`), no network — safe on any host timezone because
every `now` is converted to Asia/Kolkata first. A pre-open window
(09:00–09:15 IST) is surfaced explicitly so callers can pre-warm without
polling live quotes.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta, timezone
from enum import Enum
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")

MARKET_OPEN = time(9, 15)
MARKET_CLOSE = time(15, 30)
PRE_OPEN_START = time(9, 0)


class MarketStatus(str, Enum):
    OPEN = "OPEN"
    CLOSED = "CLOSED"
    HOLIDAY = "HOLIDAY"
    PRE_OPEN = "PRE_OPEN"


@dataclass(frozen=True)
class NseCalendar:
    """Configurable holiday list (ISO dates) + session windows."""

    holidays: frozenset[date] = frozenset()
    open_time: time = MARKET_OPEN
    close_time: time = MARKET_CLOSE
    pre_open_start: time = PRE_OPEN_START
    tz: ZoneInfo = field(default=IST, compare=False, hash=False)

    @classmethod
    def from_iso_holidays(cls, *iso_dates: str, **kwargs) -> "NseCalendar":
        holidays = frozenset(date.fromisoformat(d) for d in iso_dates if d)
        return cls(holidays=holidays, **kwargs)

    def is_holiday(self, day: date) -> bool:
        return day in self.holidays

    def status_at(self, now: datetime) -> MarketStatus:
        """Classify `now` (any tz) in IST. Naive datetimes are read as IST."""
        if now.tzinfo is None:
            now = now.replace(tzinfo=self.tz)
        local = now.astimezone(self.tz)

        if self.is_holiday(local.date()):
            return MarketStatus.HOLIDAY
        if local.weekday() >= 5:  # Sat/Sun
            return MarketStatus.CLOSED

        t = local.time()
        if t < self.pre_open_start:
            return MarketStatus.CLOSED
        if t < self.open_time:
            return MarketStatus.PRE_OPEN
        if t < self.close_time:
            return MarketStatus.OPEN
        return MarketStatus.CLOSED

    def is_open_at(self, now: datetime) -> bool:
        return self.status_at(now) is MarketStatus.OPEN

    def next_open_at(self, now: datetime) -> datetime:
        """Next instant the market opens (IST-aware), skipping weekends/holidays."""
        if now.tzinfo is None:
            now = now.replace(tzinfo=self.tz)
        local = now.astimezone(self.tz)
        candidate = datetime.combine(local.date(), self.open_time, tzinfo=self.tz)
        if local < candidate and self._is_trading_day(candidate.date()):
            return candidate
        day = local.date() + timedelta(days=1)
        while not self._is_trading_day(day):
            day += timedelta(days=1)
        return datetime.combine(day, self.open_time, tzinfo=self.tz)

    def _is_trading_day(self, day: date) -> bool:
        return day.weekday() < 5 and not self.is_holiday(day)


# Convenience: default calendar with no holidays configured.
DEFAULT_CALENDAR = NseCalendar()
