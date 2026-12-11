"""Frozen-time tests across IST boundaries (#132 acceptance criteria).

Host timezone must not matter: every instant is built timezone-aware
(UTC inputs converted to IST inside the calendar).
Run: python -m pytest engine/tests/test_market_hours.py
"""
import os
import sys
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from bullbridge_engine.market_hours import IST, MarketStatus, NseCalendar  # noqa: E402
from bullbridge_engine.scheduler import MarketHoursScheduler  # noqa: E402

CAL = NseCalendar.from_iso_holidays("2026-12-25")  # Friday holiday


def ist(y, m, d, hh, mm, ss=0):
    return datetime(y, m, d, hh, mm, ss, tzinfo=IST)


# 2026-12-10 is a Thursday; 2026-12-12 Saturday; 2026-12-25 Friday (holiday above).
def test_open_weekday_session():
    assert CAL.status_at(ist(2026, 12, 10, 10, 0)) is MarketStatus.OPEN
    assert CAL.status_at(ist(2026, 12, 10, 9, 15)) is MarketStatus.OPEN
    assert CAL.status_at(ist(2026, 12, 10, 15, 29)) is MarketStatus.OPEN


def test_pre_open_and_close_boundaries():
    assert CAL.status_at(ist(2026, 12, 10, 9, 0)) is MarketStatus.PRE_OPEN
    assert CAL.status_at(ist(2026, 12, 10, 9, 14)) is MarketStatus.PRE_OPEN
    assert CAL.status_at(ist(2026, 12, 10, 8, 59)) is MarketStatus.CLOSED
    assert CAL.status_at(ist(2026, 12, 10, 15, 30)) is MarketStatus.CLOSED
    assert CAL.status_at(ist(2026, 12, 10, 20, 0)) is MarketStatus.CLOSED


def test_weekend_closed():
    assert CAL.status_at(ist(2026, 12, 12, 10, 0)) is MarketStatus.CLOSED  # Sat
    assert CAL.status_at(ist(2026, 12, 13, 10, 0)) is MarketStatus.CLOSED  # Sun


def test_holiday_classified_holiday_even_weekday():
    assert CAL.status_at(ist(2026, 12, 25, 10, 0)) is MarketStatus.HOLIDAY


def test_utc_host_input_converts_to_ist():
    # 04:45 UTC == 10:15 IST (open); 10:00 UTC == 15:30 IST (closed).
    assert CAL.status_at(datetime(2026, 12, 10, 4, 45, tzinfo=timezone.utc)) is MarketStatus.OPEN
    assert CAL.status_at(datetime(2026, 12, 10, 10, 0, tzinfo=timezone.utc)) is MarketStatus.CLOSED


def test_naive_datetime_read_as_ist():
    assert CAL.status_at(datetime(2026, 12, 10, 10, 0)) is MarketStatus.OPEN


def test_next_open_skips_weekend_and_holiday():
    # Friday 2026-12-25 is a holiday -> next open Monday 2026-12-28 09:15 IST.
    nxt = CAL.next_open_at(ist(2026, 12, 25, 16, 0))
    assert nxt == ist(2026, 12, 28, 9, 15)
    # Saturday morning -> Monday.
    assert CAL.next_open_at(ist(2026, 12, 12, 10, 0)) == ist(2026, 12, 14, 9, 15)


def test_scheduler_skips_refresh_outside_hours_and_freezes():
    calls = []
    now = [ist(2026, 12, 10, 8, 0)]  # closed (pre-pre-open)

    def refresh():
        calls.append(1)
        return {"n": len(calls)}

    sched = MarketHoursScheduler(refresh, calendar=CAL, clock=lambda: now[0], sleep=lambda s: None)
    snap = sched.tick()
    assert calls == [] and snap["frozen"] is True and snap["data"] is None

    now[0] = ist(2026, 12, 10, 10, 0)  # open
    snap = sched.tick()
    assert calls == [1] and snap["data"] == {"n": 1} and snap["frozen"] is False

    now[0] = ist(2026, 12, 10, 16, 0)  # after close: frozen snapshot, no refresh
    snap = sched.tick()
    assert calls == [1] and snap["data"] == {"n": 1} and snap["status"] == "CLOSED"
    assert snap["snapshot_at"] is not None


def test_scheduler_holiday_no_refresh_no_error():
    calls = []
    sched = MarketHoursScheduler(
        lambda: calls.append(1),
        calendar=CAL,
        clock=lambda: ist(2026, 12, 25, 10, 0),
        sleep=lambda s: None,
    )
    snap = sched.tick()
    assert calls == [] and snap["status"] == "HOLIDAY" and snap["frozen"] is True


def test_seconds_until_next_open_naive_means_ist_not_host():
    # Greptile P1: naive 08:00 (read as IST) -> open 09:15 = 4500s, on any host tz.
    sched = MarketHoursScheduler(lambda: None, calendar=CAL, sleep=lambda s: None)
    assert sched.seconds_until_next_open(datetime(2026, 12, 10, 8, 0)) == 4500.0


def test_preopen_without_warmup_reports_frozen():
    # Greptile P2: PRE_OPEN + warm-up disabled == frozen, in both surfaces.
    calls = []
    sched = MarketHoursScheduler(
        lambda: calls.append(1),
        calendar=CAL,
        clock=lambda: ist(2026, 12, 10, 9, 5),
        sleep=lambda s: None,
    )
    assert sched.is_frozen() is True
    snap = sched.tick()
    assert calls == [] and snap["frozen"] is True and snap["status"] == "PRE_OPEN"


def test_scheduler_pre_open_opt_in_warmup():
    calls = []
    sched = MarketHoursScheduler(
        lambda: calls.append(1) or {"warm": True},
        calendar=CAL,
        refresh_in_pre_open=True,
        clock=lambda: ist(2026, 12, 10, 9, 5),
        sleep=lambda s: None,
    )
    assert sched.tick()["data"] == {"warm": True}
    assert calls == [1]
