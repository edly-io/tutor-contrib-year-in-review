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
from django.db import connections, router, transaction
from django.utils import timezone

from .conf import Config, build_config, get_config, get_service, get_settings_values
from .models import UserYearReview
from .registry import get_stats
from .stats.base import BaseStat, StatContext
from .window import ReviewPeriod, WindowConfigError, current_period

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


def compute_results(
    user, year: int, stats: list[BaseStat], tz: ZoneInfo | None = None, failed: list[str] | None = None
) -> dict[str, dict]:
    """
    Compute `stats` for `user` over `year` without storing them: {stat_id: {"data", "computed_at"}}.

    Empty results (`stat.is_empty`) become None: "nothing to show". Failing stats are left out
    (an earlier stored result is then kept) and their ids appended to `failed`.
    """
    tz = tz or user_timezone(user)
    start, end = year_range(year, tz)
    ctx = StatContext(user=user, year=year, start=start, end=end, tz=tz)
    now = timezone.now()
    entries: dict[str, dict] = {}
    for stat in stats:
        try:
            data = stat.compute(ctx)
            if stat.is_empty(data):
                data = None
        except Exception:  # noqa: BLE001 - one broken stat must not hide the others
            log.exception("year_in_review: stat %s failed for user %s, year %s", stat.id, user.id, year)
            if failed is not None:
                failed.append(stat.id)
            continue
        entries[stat.id] = _entry(data, now)
    return entries


def compute_stats(
    user, year: int, stats: list[BaseStat], tz: ZoneInfo | None = None, failed: list[str] | None = None
) -> dict[str, dict | None]:
    """Compute `stats` for `user` over `year`, store them in their service's row, return {stat_id: data}."""
    entries = compute_results(user, year, stats, tz, failed)
    by_service: dict[str, dict] = {}
    for stat in stats:
        if stat.id in entries:
            by_service.setdefault(stat.service, {})[stat.id] = entries[stat.id]
    for service, service_entries in by_service.items():
        save_results(user, year, service, service_entries)
    return {stat_id: entry["data"] for stat_id, entry in entries.items()}


def store_nothing_to_show(user, year: int, stat_ids: list[str], service: str | None = None) -> None:
    """Record that these stats have nothing to show (e.g. unavailable here), so they are not pending."""
    if stat_ids:
        now = timezone.now()
        save_results(user, year, service or get_service(), {stat_id: _entry(None, now) for stat_id in stat_ids})


def _entry(data, computed_at: datetime) -> dict:
    return {"data": data, "computed_at": computed_at.isoformat()}


def load_results(user, year: int) -> dict[str, dict]:
    """Stored entries of every service for `user` and `year`: {stat_id: {"data", "computed_at"}}."""
    merged: dict[str, dict] = {}
    for results in UserYearReview.objects.filter(user=user, year=year).values_list("results", flat=True):
        merged.update(results or {})
    return merged


def save_results(user, year: int, service: str, entries: dict[str, dict]) -> None:
    """Merge `entries` into the (user, year, service) row; locked, so concurrent writers don't lose stats."""
    now = timezone.now()
    with transaction.atomic(using=router.db_for_write(UserYearReview)):
        row, created = UserYearReview.objects.select_for_update().get_or_create(
            user=user, year=year, service=service, defaults={"results": entries, "updated_at": now}
        )
        if not created:
            row.results = {**(row.results or {}), **entries}
            row.updated_at = now
            row.save(update_fields=["results", "updated_at"])


def bulk_save_results(year: int, service: str, results_by_user: dict[int, dict[str, dict]]) -> None:
    """
    Upsert the complete `results` of many users' (year, service) rows in one statement.

    Callers pass the merged results (stored entries + new ones): the rows are replaced. Only
    `results` and `updated_at` are written to existing rows: their `share_id` and `is_shared` stay.
    """
    if not results_by_user:
        return
    now = timezone.now()
    rows = [
        UserYearReview(user_id=user_id, year=year, service=service, results=results, updated_at=now)
        for user_id, results in results_by_user.items()
    ]
    options = {"update_conflicts": True, "update_fields": ["results", "updated_at"]}
    if connections[router.db_for_write(UserYearReview)].features.supports_update_conflicts_with_target:
        options["unique_fields"] = ["user", "year", "service"]  # required by SQLite/PostgreSQL, refused by MySQL
    UserYearReview.objects.bulk_create(rows, **options)


def is_fresh(entry: dict | None, data_end: datetime, now: datetime, ttl: int) -> bool:
    """A stored result is final once computed after the year ended; before that it lives `ttl` seconds."""
    if not entry or not entry.get("computed_at"):
        return False
    try:
        computed_at = datetime.fromisoformat(entry["computed_at"])
    except (TypeError, ValueError):
        return False
    return computed_at >= data_end or (now - computed_at).total_seconds() < ttl


def compute_for_users(
    users, year: int, stats: list[BaseStat], config: Config, force: bool = False, failed: dict | None = None
) -> dict[str, int]:
    """
    Compute this service's `stats` for a batch of users and store them with one bulk upsert.

    Stored results that are still fresh are kept unless `force`. Returns counts
    {"computed", "skipped"}; failures are counted per stat id in `failed`.
    """
    service = get_service()
    users = list(users)
    stored = dict(
        UserYearReview.objects.filter(user__in=users, year=year, service=service).values_list("user_id", "results")
    )
    now = timezone.now()
    counts = {"computed": 0, "skipped": 0}
    to_save: dict[int, dict] = {}
    for user in users:
        current = stored.get(user.id) or {}
        tz = user_timezone(user)
        data_end = year_range(year, tz)[1]
        todo = [s for s in stats if force or not is_fresh(current.get(s.id), data_end, now, config.snapshot_ttl)]
        if not todo:
            counts["skipped"] += 1
            continue
        user_failed: list[str] = []
        entries = compute_results(user, year, todo, tz, user_failed)
        for stat_id in user_failed:
            if failed is not None:
                failed[stat_id] = failed.get(stat_id, 0) + 1
        if entries:
            to_save[user.id] = {**current, **entries}
        counts["computed"] += 1
    bulk_save_results(year, service, to_save)
    return counts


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


def review_period(config: Config, now: datetime, tz: ZoneInfo) -> ReviewPeriod | None:
    """The review period shown at `now` in `tz`, or None outside the window (or with an invalid one)."""
    try:
        return current_period(now.astimezone(tz).date(), config.window_start, config.window_end)
    except WindowConfigError:
        log.exception("year_in_review: invalid WINDOW_START/WINDOW_END")
        return None


def build_review(user, site=None, now: datetime | None = None) -> dict:
    """The review payload served to the MFE for `user` on `site` at `now`."""
    config = get_config(site)
    if not config.enabled:
        return {"enabled": False, "available": False}

    now = now or timezone.now()
    tz = user_timezone(user)
    period = review_period(config, now, tz)
    if period is None:
        return {"enabled": True, "available": False}

    stats = [stat for stat in get_stats(config) if stat.is_enabled(user, site)]
    _, data_end = year_range(period.year, tz)
    stored = load_results(user, period.year)

    service = get_service()
    stale = [s for s in stats if not is_fresh(stored.get(s.id), data_end, now, config.snapshot_ttl)]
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
        elif stat.id in stored:
            data = stored[stat.id].get("data")  # possibly stale: shown while a refresh runs
        else:
            if stat.service != service:
                pending.append(stat.id)
            continue
        if data is not None and not stat.is_empty(data):
            cards.append(stat.to_representation(data))

    return {
        "enabled": True,
        "available": True,
        "year": period.year,
        "window": {"start": period.window_start.isoformat(), "end": period.window_end.isoformat()},
        "timezone": str(tz),
        "stats": cards,
        "pending": pending,
        "theme": config.theme,
    }


def task_config() -> Config:
    """Config for Celery tasks and commands: Django settings only (there is no request site)."""
    return build_config(get_settings_values(), {})
