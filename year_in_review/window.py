"""
Review window: when the review of year n is shown, and which data it covers.

The window for year n opens on WINDOW_START (MM-DD) of year n and closes on WINDOW_END (MM-DD,
inclusive). When WINDOW_END falls earlier in the calendar than WINDOW_START, it is in year n+1.
Default 12-01 -> 01-31: 1 Dec n to 31 Jan n+1 shows year n.

The data always covers the calendar year n, in the user's time zone.
"""

from __future__ import annotations

import calendar
from dataclasses import dataclass
from datetime import date, datetime, time
from zoneinfo import ZoneInfo


class WindowConfigError(ValueError):
    pass


def parse_month_day(value: str) -> tuple[int, int]:
    try:
        month_str, day_str = str(value).strip().split("-")
        month, day = int(month_str), int(day_str)
    except ValueError as exc:
        raise WindowConfigError(f"Expected MM-DD, got {value!r}") from exc
    if not 1 <= month <= 12:
        raise WindowConfigError(f"Invalid month in {value!r}")
    # 29 is accepted for February: it is clamped to the 28th in non-leap years.
    if not 1 <= day <= calendar.monthrange(2024, month)[1]:
        raise WindowConfigError(f"Invalid day in {value!r}")
    return month, day


def _safe_date(year: int, month: int, day: int) -> date:
    return date(year, month, min(day, calendar.monthrange(year, month)[1]))


@dataclass(frozen=True)
class ReviewPeriod:
    year: int
    window_start: date  # first day the review is shown
    window_end: date  # last day the review is shown (inclusive)

    def contains(self, day: date) -> bool:
        return self.window_start <= day <= self.window_end

    def data_range(self, tz: ZoneInfo) -> tuple[datetime, datetime]:
        """[start, end) of the reviewed year, as aware datetimes in `tz`."""
        start = datetime.combine(date(self.year, 1, 1), time.min, tzinfo=tz)
        end = datetime.combine(date(self.year + 1, 1, 1), time.min, tzinfo=tz)
        return start, end


def period_for_year(year: int, window_start: str, window_end: str) -> ReviewPeriod:
    start_md = parse_month_day(window_start)
    end_md = parse_month_day(window_end)
    end_year = year + 1 if end_md < start_md else year
    return ReviewPeriod(
        year=year,
        window_start=_safe_date(year, *start_md),
        window_end=_safe_date(end_year, *end_md),
    )


def current_period(today: date, window_start: str, window_end: str) -> ReviewPeriod | None:
    """The period whose window contains `today`, or None outside every window."""
    for year in (today.year, today.year - 1):
        period = period_for_year(year, window_start, window_end)
        if period.contains(today):
            return period
    return None


def latest_period(today: date, window_start: str, window_end: str) -> ReviewPeriod:
    """The open period, else the most recent one whose window has started (for snapshots)."""
    if period := current_period(today, window_start, window_end):
        return period
    for year in (today.year, today.year - 1):
        period = period_for_year(year, window_start, window_end)
        if period.window_start <= today:
            return period
    return period_for_year(today.year - 1, window_start, window_end)
