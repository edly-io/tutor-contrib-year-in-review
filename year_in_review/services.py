"""
Building a user's review: read stored results, compute what is missing or stale, ask the other
service (CMS) for the stats only it can run.
"""

from __future__ import annotations

import logging
from datetime import date, datetime, time
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.conf import settings
from django.core.cache import cache
from django.utils import timezone

from .conf import Config, build_config, get_config, get_service, get_settings_values
from .models import UserYearReview
from .registry import get_stats
from .stats.base import BaseStat, StatContext
from .window import WindowConfigError, current_period

log = logging.getLogger(__name__)

REMOTE_REQUEST_TIMEOUT = 600  # don't re-enqueue the same user's remote stats more often than this


def user_timezone(user) -> ZoneInfo:
    """The user's time zone preference, else settings.TIME_ZONE, else UTC."""
    preference = None
    try:
        from openedx.core.djangoapps.user_api.preferences.api import get_user_preference

        preference = get_user_preference(user, "time_zone")
    except ImportError:
        pass
    except Exception:  # noqa: BLE001 - a broken preference must not break the review
        log.warning("year_in_review: could not read time_zone preference of user %s", user.id)
    for name in (preference, getattr(settings, "TIME_ZONE", None), "UTC"):
        if not name:
            continue
        try:
            return ZoneInfo(name)
        except (ZoneInfoNotFoundError, ValueError):
            continue
    return ZoneInfo("UTC")


def year_range(year: int, tz: ZoneInfo) -> tuple[datetime, datetime]:
    return (
        datetime.combine(date(year, 1, 1), time.min, tzinfo=tz),
        datetime.combine(date(year + 1, 1, 1), time.min, tzinfo=tz),
    )


def compute_stats(user, year: int, stats: list[BaseStat], tz: ZoneInfo | None = None) -> dict[str, dict | None]:
    """Compute `stats` for `user` over `year`, store them, return {stat_id: data}. Failing stats are skipped."""
    tz = tz or user_timezone(user)
    start, end = year_range(year, tz)
    ctx = StatContext(user=user, year=year, start=start, end=end, tz=tz)
    results: dict[str, dict | None] = {}
    for stat in stats:
        try:
            data = stat.compute(ctx)
        except Exception:  # noqa: BLE001 - one broken stat must not hide the others
            log.exception("year_in_review: stat %s failed for user %s, year %s", stat.id, user.id, year)
            continue
        UserYearReview.objects.update_or_create(
            user=user,
            year=year,
            stat_id=stat.id,
            defaults={"payload": data, "computed_at": timezone.now()},
        )
        results[stat.id] = data
    return results


def is_fresh(row: UserYearReview | None, data_end: datetime, now: datetime, ttl: int) -> bool:
    """A stored result is final once computed after the year ended; before that it lives `ttl` seconds."""
    if row is None:
        return False
    return row.computed_at >= data_end or (now - row.computed_at).total_seconds() < ttl


def request_remote_compute(user, year: int, service: str, stat_ids: list[str], config: Config) -> None:
    """Enqueue stats that only `service` can run on that service's Celery queue (once per timeout)."""
    if service != "cms" or not stat_ids:
        log.warning("year_in_review: no queue to run %s stats %s", service, stat_ids)
        return
    if not cache.add(f"year_in_review:requested:{service}:{user.id}:{year}", True, REMOTE_REQUEST_TIMEOUT):
        return
    from .tasks import compute_user_review

    compute_user_review.apply_async(
        kwargs={"user_id": user.id, "year": year, "stat_ids": stat_ids}, queue=config.cms_queue
    )


def build_review(user, site=None, now: datetime | None = None) -> dict:
    """The review payload served to the MFE for `user` on `site` at `now`."""
    config = get_config(site)
    if not config.enabled:
        return {"available": False}

    now = now or timezone.now()
    tz = user_timezone(user)
    try:
        period = current_period(now.astimezone(tz).date(), config.window_start, config.window_end)
    except WindowConfigError:
        log.exception("year_in_review: invalid WINDOW_START/WINDOW_END")
        return {"available": False}
    if period is None:
        return {"available": False}

    stats = [stat for stat in get_stats(config) if stat.is_enabled(user, site)]
    _, data_end = year_range(period.year, tz)
    rows = {
        row.stat_id: row
        for row in UserYearReview.objects.filter(user=user, year=period.year, stat_id__in=[s.id for s in stats])
    }

    service = get_service()
    stale = [s for s in stats if not is_fresh(rows.get(s.id), data_end, now, config.snapshot_ttl)]
    computed = compute_stats(user, period.year, [s for s in stale if s.service == service], tz)

    remote: dict[str, list[str]] = {}
    for stat in stale:
        if stat.service != service:
            remote.setdefault(stat.service, []).append(stat.id)
    for other_service, ids in remote.items():
        request_remote_compute(user, period.year, other_service, ids, config)

    cards, pending = [], []
    for stat in stats:
        if stat.id in computed:
            data = computed[stat.id]
        elif stat.id in rows:
            data = rows[stat.id].payload  # possibly stale: shown while a refresh runs
        else:
            if stat.service != service:
                pending.append(stat.id)
            continue
        if data is not None:
            cards.append(stat.to_representation(data))

    return {
        "available": True,
        "year": period.year,
        "window": {"start": period.window_start.isoformat(), "end": period.window_end.isoformat()},
        "timezone": str(tz),
        "stats": cards,
        "pending": pending,
    }


def task_config() -> Config:
    """Config for Celery tasks and commands: Django settings only (there is no request site)."""
    return build_config(get_settings_values(), {})
