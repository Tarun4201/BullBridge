"""Market-hours-aware refresh scheduler (#132).

Runs a caller-supplied `refresh` callable only during OPEN (and optionally
PRE_OPEN warm-up); outside those windows the last snapshot is frozen and
reported as such — never refreshed, never errored. Clock and sleep are
injectable so tests freeze time across IST boundaries deterministically.
"""
from __future__ import annotations

import time as _time
from collections.abc import Callable
from datetime import datetime, timezone
from typing import Any

from .market_hours import DEFAULT_CALENDAR, IST, MarketStatus, NseCalendar

RefreshFn = Callable[[], Any]


class MarketHoursScheduler:
    def __init__(
        self,
        refresh: RefreshFn,
        *,
        calendar: NseCalendar = DEFAULT_CALENDAR,
        interval_seconds: float = 60.0,
        refresh_in_pre_open: bool = False,
        clock: Callable[[], datetime] | None = None,
        sleep: Callable[[float], None] | None = None,
    ) -> None:
        self._refresh = refresh
        self._calendar = calendar
        self._interval = float(interval_seconds)
        self._refresh_in_pre_open = refresh_in_pre_open
        self._clock = clock or (lambda: datetime.now(timezone.utc))
        self._sleep = sleep or _time.sleep
        self._snapshot: Any = None
        self._snapshot_at: datetime | None = None
        self._stopped = False

    # -- status surface ------------------------------------------------------
    def market_status(self, now: datetime | None = None) -> MarketStatus:
        return self._calendar.status_at(now or self._clock())

    def is_frozen(self, now: datetime | None = None) -> bool:
        return self.market_status(now) in (MarketStatus.CLOSED, MarketStatus.HOLIDAY)

    def snapshot(self) -> dict[str, Any]:
        """Current snapshot + freshness metadata (explicit freeze state)."""
        status = self.market_status()
        return {
            "status": status.value,
            "frozen": status in (MarketStatus.CLOSED, MarketStatus.HOLIDAY),
            "snapshot_at": self._snapshot_at.isoformat() if self._snapshot_at else None,
            "data": self._snapshot,
        }

    # -- behaviour ------------------------------------------------------------
    def tick(self) -> dict[str, Any]:
        """One scheduler step: refresh iff open (or pre-open warm-up enabled).

        Returns the snapshot dict either way; outside market hours the
        previous snapshot is returned untouched (frozen after close).
        """
        status = self.market_status()
        should_refresh = status is MarketStatus.OPEN or (
            status is MarketStatus.PRE_OPEN and self._refresh_in_pre_open
        )
        if should_refresh:
            self._snapshot = self._refresh()
            self._snapshot_at = self._clock()
        return self.snapshot()

    def run(self, *, max_ticks: int | None = None) -> None:
        """Loop `tick()` every interval until stopped (or max_ticks for tests)."""
        ticks = 0
        while not self._stopped:
            self.tick()
            ticks += 1
            if max_ticks is not None and ticks >= max_ticks:
                break
            self._sleep(self._interval)

    def stop(self) -> None:
        self._stopped = True

    def seconds_until_next_open(self, now: datetime | None = None) -> float:
        now = now or self._clock()
        if self._calendar.is_open_at(now):
            return 0.0
        delta = self._calendar.next_open_at(now) - now.astimezone(IST)
        return max(0.0, delta.total_seconds())
