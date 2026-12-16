"""
Signal-driven recompute of stored reviews.

A stat lists in `recompute_on` the signals after which a user's stored result is stale. In
AppConfig.ready, `connect_signals()` connects one receiver per (signal, sender) for the stats that
run in this service, are not disabled in the Django settings and are available here.

When such a signal fires, for each user the stats' `users_from_signal()` return:

1. nothing happens unless the user already has a stored review (`UserYearReview` row) for the
   current year and the stat's service: users who never opened their review cost nothing;
2. a cache key per (service, user, year) debounces: the first signal enqueues one
   `compute_user_review(force=True)` task, `RECOMPUTE_DELAY` seconds later; signals that come
   before it runs only add their stat ids to the key, which the task reads when it starts.

So a burst of changes (a learner completing 40 blocks) costs one task. The receiver never raises
into the code that sent the signal: errors are logged.
"""

from __future__ import annotations

import logging
from collections import defaultdict

from django.core.cache import cache
from django.utils import timezone
from django.utils.module_loading import import_string

log = logging.getLogger(__name__)

# The pending stat ids stay a little longer than the delay, in case the worker is late.
KEY_GRACE = 600


def recompute_key(service: str, user_id: int, year: int) -> str:
    return f"year_in_review:recompute:{service}:{user_id}:{year}"


def pop_pending(service: str, user_id: int, year: int) -> list[str]:
    """Stat ids queued for this user's debounced recompute (and end the debounce window)."""
    key = recompute_key(service, user_id, year)
    ids = cache.get(key) or []
    cache.delete(key)
    return list(ids)


def parse_spec(spec) -> tuple[str | object, object | None]:
    """A `recompute_on` item -> (signal or its dotted path, sender or None)."""
    if isinstance(spec, tuple | list):
        if len(spec) != 2:
            raise ValueError(f"expected (signal, sender), got {spec!r}")
        return spec[0], spec[1]
    return spec, None


def resolve_signal(signal):
    from django.dispatch import Signal

    if isinstance(signal, str):
        signal = import_string(signal)
    if not isinstance(signal, Signal):
        raise TypeError(f"{signal!r} is not a Signal")
    return signal


def resolve_sender(sender):
    if isinstance(sender, str):
        from django.apps import apps

        return apps.get_model(sender)  # "app_label.ModelName"
    return sender


def _spec_name(signal, sender) -> str:
    signal_name = signal if isinstance(signal, str) else repr(signal)
    if sender is None:
        return signal_name
    sender_name = sender if isinstance(sender, str) else f"{sender.__module__}.{sender.__qualname__}"
    return f"{signal_name}:{sender_name}"


def connect_signals() -> list[str]:
    """
    Connect the `recompute_on` signals of this service's enabled, available stats.

    Returns the names of the connected (signal, sender) pairs. Specs that cannot be resolved are
    logged and skipped, so a missing app never breaks start-up.
    """
    from django.db.models.signals import ModelSignal

    from .conf import get_service
    from .registry import _is_available, stat_classes
    from .services import task_config

    config = task_config()
    service = get_service()
    groups: dict[str, dict] = {}
    for cls in stat_classes():
        if not cls.recompute_on or cls.service != service or config.is_stat_disabled(cls.id):
            continue
        if not _is_available(cls):
            continue
        for spec in cls.recompute_on:
            try:
                raw_signal, raw_sender = parse_spec(spec)
                signal = resolve_signal(raw_signal)
                sender = resolve_sender(raw_sender) if raw_sender is not None else None
                if sender is None and isinstance(signal, ModelSignal):
                    raise ValueError("model signals need a sender: use (signal path, 'app_label.ModelName')")
            except Exception:  # noqa: BLE001 - one bad spec must not break start-up
                log.exception("year_in_review: cannot connect recompute_on %r of stat %s", spec, cls.id)
                continue
            name = _spec_name(raw_signal, raw_sender)
            group = groups.setdefault(name, {"signal": signal, "sender": sender, "stats": []})
            group["stats"].append(cls)

    for name, group in groups.items():
        receiver = make_receiver(tuple(group["stats"]))
        # The receiver is a closure: keep a strong reference (weak=False); one per pair (dispatch_uid).
        group["signal"].connect(receiver, sender=group["sender"], weak=False, dispatch_uid=f"year_in_review:{name}")
        log.debug("year_in_review: recompute on %s for %s", name, [cls.id for cls in group["stats"]])
    return list(groups)


def make_receiver(stat_classes: tuple):
    def receiver(signal=None, sender=None, **kwargs):
        on_signal(stat_classes, signal, sender, **kwargs)

    return receiver


def on_signal(stat_classes, signal, sender, **kwargs) -> None:
    """Find the users whose stats changed and schedule their recompute. Never raises."""
    try:
        stats_by_user: dict[tuple[int, str], set[str]] = defaultdict(set)
        for cls in stat_classes:
            try:
                user_ids = cls.users_from_signal(signal, sender, **kwargs) or ()
            except Exception:  # noqa: BLE001
                log.exception("year_in_review: users_from_signal() of stat %s failed", cls.id)
                continue
            for user_id in user_ids:
                if user_id is not None:
                    stats_by_user[(int(user_id), cls.service)].add(cls.id)
        if not stats_by_user:
            return
        year = timezone.now().year  # in UTC: close enough to the user's year (see README)
        for (user_id, service), stat_ids in stats_by_user.items():
            schedule_recompute(user_id, year, service, sorted(stat_ids))
    except Exception:  # noqa: BLE001 - never break the code that sent the signal
        log.exception("year_in_review: recompute after signal %r failed", signal)


def schedule_recompute(user_id: int, year: int, service: str, stat_ids: list[str]) -> bool:
    """
    Debounced recompute of `stat_ids` for a user who already has a stored review.

    Returns True when a task was enqueued (False: no stored review, or one is already queued and
    the ids were added to it).
    """
    from .models import UserYearReview
    from .services import task_config

    config = task_config()
    if not config.enabled:
        return False
    key = recompute_key(service, user_id, year)
    pending = cache.get(key)
    if pending is not None:  # a task is queued: add the ids, no query
        _merge(key, pending, stat_ids, config.recompute_delay)
        return False
    if not UserYearReview.objects.filter(user_id=user_id, year=year, service=service).exists():
        return False
    if not cache.add(key, list(stat_ids), config.recompute_delay + KEY_GRACE):
        _merge(key, cache.get(key) or [], stat_ids, config.recompute_delay)  # another process won the race
        return False

    from .tasks import compute_user_review

    try:
        compute_user_review.apply_async(
            kwargs={"user_id": user_id, "year": year, "stat_ids": list(stat_ids), "force": True, "debounced": True},
            countdown=config.recompute_delay,
        )
    except Exception:
        cache.delete(key)  # no task: let the next change try again
        raise
    return True


def _merge(key: str, pending, stat_ids: list[str], delay: int) -> None:
    merged = sorted(set(pending) | set(stat_ids))
    if merged != sorted(pending):
        cache.set(key, merged, delay + KEY_GRACE)
