"""Pure helpers that turn activity timestamps into day-level statistics (no Django, no edx-platform)."""

from __future__ import annotations

from collections import Counter
from collections.abc import Iterable
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo


def daily_counts(timestamps: Iterable[datetime], tz: ZoneInfo) -> Counter[date]:
    """Number of events per local calendar day."""
    return Counter(ts.astimezone(tz).date() for ts in timestamps)


def longest_streak(days: Iterable[date]) -> tuple[int, date | None, date | None]:
    """(length, first day, last day) of the longest run of consecutive active days."""
    ordered = sorted(set(days))
    best = (0, None, None)
    run_start = prev = None
    for day in ordered:
        if prev is None or day - prev != timedelta(days=1):
            run_start = day
        length = (day - run_start).days + 1
        if length > best[0]:
            best = (length, run_start, day)
        prev = day
    return best


def monthly_totals(counts: Counter[date], year: int) -> list[int]:
    """Events per month of `year`, January first."""
    totals = [0] * 12
    for day, count in counts.items():
        if day.year == year:
            totals[day.month - 1] += count
    return totals
