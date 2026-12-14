from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from year_in_review.stats.activity import daily_counts, longest_streak, monthly_totals


def test_daily_counts_use_local_day():
    karachi = ZoneInfo("Asia/Karachi")  # UTC+5
    stamps = [
        datetime(2026, 3, 1, 20, 0, tzinfo=UTC),  # 2 March in Karachi
        datetime(2026, 3, 1, 10, 0, tzinfo=UTC),  # 1 March
        datetime(2026, 3, 1, 11, 0, tzinfo=UTC),  # 1 March
    ]
    assert daily_counts(stamps, karachi) == {date(2026, 3, 1): 2, date(2026, 3, 2): 1}


def test_longest_streak():
    days = [date(2026, 1, 1), date(2026, 1, 2), date(2026, 1, 5), date(2026, 1, 6), date(2026, 1, 7), date(2026, 1, 7)]
    assert longest_streak(days) == (3, date(2026, 1, 5), date(2026, 1, 7))


def test_longest_streak_across_month_and_empty():
    assert longest_streak([date(2026, 1, 31), date(2026, 2, 1)]) == (2, date(2026, 1, 31), date(2026, 2, 1))
    assert longest_streak([]) == (0, None, None)


def test_monthly_totals_ignore_other_years():
    counts = {date(2026, 1, 3): 2, date(2026, 1, 9): 1, date(2026, 12, 31): 4, date(2027, 1, 1): 9}
    assert monthly_totals(counts, 2026) == [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4]
