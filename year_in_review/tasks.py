"""Celery tasks. They run in the worker of the service that enqueued them (or the queue given)."""

from __future__ import annotations

import logging

from celery import shared_task
from django.contrib.auth import get_user_model
from django.utils import timezone

from .conf import get_service
from .registry import get_stats, unavailable_ids
from .services import (
    compute_for_users,
    compute_stats,
    is_fresh,
    load_results,
    store_nothing_to_show,
    task_config,
    user_timezone,
    year_range,
)

log = logging.getLogger(__name__)


@shared_task(ignore_result=True)
def compute_user_review(
    user_id: int, year: int, stat_ids: list[str] | None = None, force: bool = False, debounced: bool = False
) -> None:
    """
    Compute and store this service's stats (optionally only `stat_ids`) for one user and year.

    Stored results that are still fresh are kept unless `force`. `debounced`: enqueued after a
    signal (see `year_in_review.recompute`); the stat ids that other signals queued meanwhile are added.
    """
    service = get_service()
    if debounced:
        from .recompute import pop_pending

        stat_ids = sorted(set(stat_ids or []) | set(pop_pending(service, user_id, year)))
    user = get_user_model().objects.filter(id=user_id).first()
    if user is None:
        log.info("year_in_review: user %s no longer exists", user_id)
        return
    config = task_config()
    stats = get_stats(config, service=service, ids=stat_ids)
    if stats and not force:
        stored = load_results(user, year)
        tz = user_timezone(user)
        data_end = year_range(year, tz)[1]
        now = timezone.now()
        stats = [s for s in stats if not is_fresh(stored.get(s.id), data_end, now, config.snapshot_ttl)]
    if stats:
        compute_stats(user, year, stats)
    if stat_ids:
        # Requested by the other service, which cannot check this service's apps: record the
        # unavailable ones as "nothing to show" so they stop being pending.
        store_nothing_to_show(user, year, unavailable_ids(service, stat_ids))


@shared_task(ignore_result=True)
def compute_users_review(
    user_ids: list[int], year: int, stat_ids: list[str] | None = None, force: bool = False
) -> None:
    """Compute and store this service's stats for a batch of users (one bulk write). Used by the command."""
    config = task_config()
    stats = get_stats(config, service=get_service(), ids=stat_ids)
    if not stats:
        return
    users = get_user_model().objects.filter(id__in=user_ids, is_active=True).order_by("id")
    failed: dict[str, int] = {}
    counts = compute_for_users(users, year, stats, config, force=force, failed=failed)
    if failed:
        log.warning("year_in_review: batch of %s users, year %s: failed stats %s", len(user_ids), year, failed)
    log.info("year_in_review: batch of %s users, year %s: %s", len(user_ids), year, counts)
