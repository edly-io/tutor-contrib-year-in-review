"""
Stat registry: every concrete subclass of BaseStat is a stat.

A subclass is only seen once its module is imported. `autodiscover()` (run in AppConfig.ready)
imports:
  1. the built-in stat modules of this app;
  2. a `year_in_review_stats` module in every installed Django app, if present
     (e.g. `my_app/year_in_review_stats.py`), like Django admin's autodiscovery;
  3. every module named by the `year_in_review.stats` entry point group, for packages that are
     not Django apps.

`get_stats()` then lists the stats, minus the ids disabled in Django settings or the site's
SiteConfiguration. `BaseStat.is_enabled(user, site)` is checked by the caller, per user.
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


def stat_classes(root: type[BaseStat] = BaseStat) -> list[type[BaseStat]]:
    """All concrete subclasses of `root`, ordered by (order, id). Raises on missing or duplicate ids."""
    classes: dict[str, type[BaseStat]] = {}
    for cls in _all_subclasses(root):
        if cls.is_abstract():
            continue
        if not cls.id:
            raise ImproperlyConfigured(f"{cls.__module__}.{cls.__qualname__} must set `id` (or `abstract = True`)")
        other = classes.get(cls.id)
        if other is not None and other is not cls:
            raise ImproperlyConfigured(
                f"Duplicate year-in-review stat id {cls.id!r}: "
                f"{other.__module__}.{other.__qualname__} and {cls.__module__}.{cls.__qualname__}"
            )
        classes[cls.id] = cls
    return sorted(classes.values(), key=lambda c: (c.order, c.id))


def get_stats(config: Config, service: str | None = None, ids: list[str] | None = None) -> list[BaseStat]:
    """
    Stat instances that are not disabled by `config`.

    service: only stats that run in this service ('lms'/'cms').
    ids: only these stat ids.
    """
    stats = []
    for cls in stat_classes():
        if config.is_stat_disabled(cls.id):
            continue
        if service is not None and cls.service != service:
            continue
        if ids is not None and cls.id not in ids:
            continue
        stats.append(cls())
    return stats
