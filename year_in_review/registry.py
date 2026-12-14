"""
Stat registry: every concrete subclass of BaseStat is a stat.

A subclass is only seen once its module is imported. `autodiscover()` (run in AppConfig.ready)
imports:
  1. the built-in stat modules of this app;
  2. a `year_in_review_stats` module in every installed Django app, if present
     (e.g. `my_app/year_in_review_stats.py`), like Django admin's autodiscovery;
  3. every module named by the `year_in_review.stats` entry point group, for packages that are
     not Django apps.

Overriding: a subclass that keeps its parent's `id` replaces the parent (the most-derived class
wins), so a deployment can change a built-in stat without renaming it:

    class TIUnitsCompleted(UnitsCompleted):  # id "units_completed"
        def compute(self, ctx): ...

Two classes with the same id where neither is a subclass of the other (or two subclasses of one
parent that both keep its id) are a conflict and raise ImproperlyConfigured.

`get_stats()` then lists the stats, minus the ids disabled in Django settings or the site's
SiteConfiguration and, for stats of the current service, those whose `is_available()` is False.
`BaseStat.is_enabled(user, site)` is checked by the caller, per user.
"""

from __future__ import annotations

import importlib
import logging
from importlib.metadata import entry_points

from django.core.exceptions import ImproperlyConfigured

from .conf import Config
from .stats import BUILTIN_MODULES
from .stats.base import BaseStat

log = logging.getLogger(__name__)

ENTRY_POINT_GROUP = "year_in_review.stats"
APP_MODULE_NAME = "year_in_review_stats"


def autodiscover() -> None:
    from django.utils.module_loading import autodiscover_modules

    for module in BUILTIN_MODULES:
        importlib.import_module(module)
    autodiscover_modules(APP_MODULE_NAME)
    for entry_point in entry_points(group=ENTRY_POINT_GROUP):
        try:
            entry_point.load()
        except Exception:  # one broken extension must not take the feature down
            log.exception("year_in_review: could not load stats entry point %s", entry_point.name)


def _all_subclasses(cls: type) -> list[type]:
    found, stack = [], list(cls.__subclasses__())
    while stack:
        sub = stack.pop()
        found.append(sub)
        stack.extend(sub.__subclasses__())
    return found


def _name(cls: type) -> str:
    return f"{cls.__module__}.{cls.__qualname__}"


def stat_classes(root: type[BaseStat] = BaseStat) -> list[type[BaseStat]]:
    """
    The stat of each id among the concrete subclasses of `root`, ordered by (order, id).

    When classes share an id, a class that another one subclasses is replaced by it. Raises on a
    missing id or on classes with the same id that do not override each other.
    """
    by_id: dict[str, list[type[BaseStat]]] = {}
    for cls in set(_all_subclasses(root)):
        if cls.is_abstract():
            continue
        if not cls.id:
            raise ImproperlyConfigured(f"{_name(cls)} must set `id` (or `abstract = True`)")
        by_id.setdefault(cls.id, []).append(cls)

    chosen = []
    for stat_id, candidates in by_id.items():
        # Keep the classes that no other candidate overrides.
        winners = [c for c in candidates if not any(o is not c and issubclass(o, c) for o in candidates)]
        if len(winners) > 1:
            names = ", ".join(sorted(_name(c) for c in winners))
            raise ImproperlyConfigured(
                f"Duplicate year-in-review stat id {stat_id!r}: {names}. To replace a stat, subclass it "
                "and keep its id; otherwise give the new stat another id."
            )
        if len(candidates) > 1:
            log.debug("year_in_review: stat %r provided by %s", stat_id, _name(winners[0]))
        chosen.append(winners[0])
    return sorted(chosen, key=lambda c: (c.order, c.id))


def unavailable_ids(service: str, ids: list[str] | None = None) -> list[str]:
    """Ids of the stats of `service` that this deployment cannot compute (`is_available()` False)."""
    return [
        cls.id
        for cls in stat_classes()
        if cls.service == service and (ids is None or cls.id in ids) and not _is_available(cls)
    ]


def _is_available(cls: type[BaseStat]) -> bool:
    try:
        return bool(cls.is_available())
    except Exception:  # a broken check hides the stat instead of breaking the review
        log.exception("year_in_review: is_available() of stat %s failed", cls.id)
        return False


def get_stats(config: Config, service: str | None = None, ids: list[str] | None = None) -> list[BaseStat]:
    """
    Stat instances that are not disabled by `config` and that this deployment can compute.

    service: only stats that run in this service ('lms'/'cms').
    ids: only these stat ids.

    `is_available()` is checked only for stats of the current service: a CMS-only app cannot be
    checked from the LMS, so CMS stats are checked by the CMS task (see tasks.py).
    """
    from .conf import get_service

    current = get_service()
    stats = []
    for cls in stat_classes():
        if config.is_stat_disabled(cls.id):
            continue
        if service is not None and cls.service != service:
            continue
        if ids is not None and cls.id not in ids:
            continue
        if cls.service == current and not _is_available(cls):
            continue
        stats.append(cls())
    return stats
