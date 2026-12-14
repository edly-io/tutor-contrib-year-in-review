"""Celery tasks. They run in the worker of the service that enqueued them (or the queue given)."""

from __future__ import annotations

import logging

from celery import shared_task
from django.contrib.auth import get_user_model

from .conf import get_service
from .registry import get_stats
from .services import compute_stats, task_config

log = logging.getLogger(__name__)


@shared_task(ignore_result=True)
def compute_user_review(user_id: int, year: int, stat_ids: list[str] | None = None) -> None:
    """Compute and store this service's stats (optionally only `stat_ids`) for one user and year."""
    user = get_user_model().objects.filter(id=user_id).first()
    if user is None:
        log.info("year_in_review: user %s no longer exists", user_id)
        return
    stats = get_stats(task_config(), service=get_service(), ids=stat_ids)
    if stats:
        compute_stats(user, year, stats)
