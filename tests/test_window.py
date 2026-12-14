from datetime import date
from zoneinfo import ZoneInfo

import pytest

from year_in_review.window import (
    WindowConfigError,
    current_period,
    latest_period,
    parse_month_day,
    period_for_year,
)

DEFAULT = ("12-01", "01-31")


@pytest.mark.parametrize(
    "today, year",
    [
        (date(2025, 12, 1), 2025),
        (date(2026, 1, 31), 2025),
        (date(2026, 12, 14), 2026),
        (date(2027, 1, 1), 2026),
        (date(2027, 12, 31), 2027),
        (date(2028, 1, 31), 2027),
    ],
)
def test_default_window_shows_previous_december_year(today, year):
    assert current_period(today, *DEFAULT).year == year


@pytest.mark.parametrize("today", [date(2026, 2, 1), date(2026, 6, 15), date(2026, 11, 30)])
def test_default_window_closed_outside(today):
    assert current_period(today, *DEFAULT) is None


def test_window_bounds():
    period = period_for_year(2026, *DEFAULT)
    assert (period.window_start, period.window_end) == (date(2026, 12, 1), date(2027, 1, 31))


def test_window_within_one_year():
    period = period_for_year(2026, "03-01", "03-31")
    assert (period.window_start, period.window_end) == (date(2026, 3, 1), date(2026, 3, 31))
    assert current_period(date(2026, 3, 15), "03-01", "03-31").year == 2026
    assert current_period(date(2026, 4, 1), "03-01", "03-31") is None


def test_feb_29_is_clamped_in_non_leap_years():
    assert period_for_year(2025, "12-01", "02-29").window_end == date(2026, 2, 28)
    assert period_for_year(2027, "12-01", "02-29").window_end == date(2028, 2, 29)


@pytest.mark.parametrize("value", ["", "12", "13-01", "00-10", "02-30", "aa-bb", "12-01-2026"])
def test_invalid_month_day(value):
    with pytest.raises(WindowConfigError):
        parse_month_day(value)


def test_data_range_is_calendar_year_in_user_timezone():
    tz = ZoneInfo("Asia/Karachi")
    start, end = period_for_year(2026, *DEFAULT).data_range(tz)
    assert start.isoformat() == "2026-01-01T00:00:00+05:00"
    assert end.isoformat() == "2027-01-01T00:00:00+05:00"


def test_latest_period():
    assert latest_period(date(2026, 12, 14), *DEFAULT).year == 2026  # open
    assert latest_period(date(2026, 6, 1), *DEFAULT).year == 2025  # closed: last started window
