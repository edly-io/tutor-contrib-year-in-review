"""
The stat contract.

Every concrete subclass of `BaseStat` is a stat: it is listed automatically once its module is
imported (see `year_in_review.registry` for how modules are discovered), unless its id is in
DISABLED_STATS of the Django settings or of the site's SiteConfiguration.

    class SpeechesGiven(BaseStat):
        id = "speeches_given"
        title = _("Speeches given")

        def compute(self, ctx):
            count = Speech.objects.filter(user=ctx.user, date__gte=ctx.start, date__lt=ctx.end).count()
            return {"value": count} if count else None

Rules for subclasses:
- `compute()` must not depend on the site: results are stored per (user, year, stat) and shared by
  every site. Use `is_enabled(user, site)` to hide a stat on some sites or for some users.
- A stat whose `service` is "cms" runs only in the CMS (and its Celery workers). Import CMS-only
  modules inside `compute()`, never at module level: this module is imported by the LMS too.
- Return None from `compute()` when there is nothing to show; the card is then left out. Data that
  `is_empty()` considers empty (0, no items, all-zero bars, no days) is left out the same way.
- Set `required_apps` (or override `is_available()`) when the stat needs Django apps that a
  deployment may not have: an unavailable stat is not computed, stored or shown.
- To change a stat, subclass it and keep its `id`: the subclass replaces it (see the registry).
  That is also how to give a built-in stat another `background_image`.
- `background_image` is the picture behind the stat's story card; `get_summary()` is its line on
  the final summary card (custom stats included).
- Intermediate base classes set `abstract = True` in their own body (it is not inherited).
"""

from __future__ import annotations

import abc
import inspect
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo


class StatType:
    """How the frontend renders a stat's `data` (the MFE picks a card component by type)."""

    NUMBER = "number"  # {"value": int|float, "unit"?: str}
    LIST = "list"  # {"value": int, "items": [{"label": str, ...}]}
    HEATMAP = "heatmap"  # {"days": {"YYYY-MM-DD": int}}
    BARS = "bars"  # {"labels": [str], "values": [number]}
    HIGHLIGHT = "highlight"  # {"label": str, "value": str|number}


class Audience:
    LEARNER = "learner"
    AUTHOR = "author"


class Service:
    LMS = "lms"
    CMS = "cms"


@dataclass
class StatContext:
    """What a stat computes over: one user, one reviewed year, [start, end) in the user's time zone."""

    user: Any
    year: int
    start: datetime
    end: datetime
    tz: ZoneInfo
    # Shared between stats of one computation run, to avoid repeating the same query.
    memo: dict = field(default_factory=dict)

    def memoize(self, key: str, func):
        if key not in self.memo:
            self.memo[key] = func()
        return self.memo[key]


class BaseStat(abc.ABC):
    abstract = True

    id: str = ""
    title: str = ""
    description: str = ""
    type: str = StatType.NUMBER
    audience: str = Audience.LEARNER
    service: str = Service.LMS
    order: int = 100
    # Django app names (AppConfig.name) the stat reads from, checked by the default is_available().
    required_apps: tuple[str, ...] = ()
    # Picture behind the stat's story card: "https://…", or "/path" served by the LMS. Empty: the
    # MFE's built-in illustration for this stat id or type.
    background_image: str = ""

    @classmethod
    def is_abstract(cls) -> bool:
        return bool(cls.__dict__.get("abstract", False)) or inspect.isabstract(cls)

    @classmethod
    def is_available(cls) -> bool:
        """Whether this deployment can compute the stat at all (checked in the service it runs in).

        Called for every review: keep it cheap. Default: all `required_apps` are installed.
        """
        from django.apps import apps

        return all(apps.is_installed(app) for app in cls.required_apps)

    def is_enabled(self, user, site=None) -> bool:
        """Whether this user sees this stat on this site. Default: everyone."""
        return True

    @abc.abstractmethod
    def compute(self, ctx: StatContext) -> dict | None:
        """Return the stat's data for ctx.user over [ctx.start, ctx.end), or None to hide it."""

    def is_empty(self, data) -> bool:
        """Whether `data` has nothing to show (the card is then left out). Override for custom shapes."""
        if not data:
            return True
        if not isinstance(data, dict):
            return False
        if "items" in data:
            return not data["items"] and not data.get("value")
        if "values" in data:
            return not any(data["values"] or [])
        if "days" in data:
            return not any((data["days"] or {}).values())
        if "value" in data:
            return data["value"] in (None, "", 0)
        return False

    def get_background_image(self) -> str | None:
        """Absolute URL of `background_image` (a "/path" is made absolute with LMS_ROOT_URL), or None."""
        image = (self.background_image or "").strip()
        if not image:
            return None
        if image.startswith(("https://", "http://")):
            return image
        if image.startswith("/"):
            from django.conf import settings

            return f"{(getattr(settings, 'LMS_ROOT_URL', '') or '').rstrip('/')}{image}"
        return None

    def get_summary(self, data: dict) -> dict | None:
        """
        The stat's line on the summary card: {"label", "value", "unit"?}, or None to leave it out.

        Default: `value` (number or text), the sum of `values` (bars) or of `days` (heatmap).
        Override it for custom data shapes.
        """
        if not isinstance(data, dict):
            return None
        value = data.get("value")
        if value is None and "values" in data:
            value = sum(v for v in data["values"] or [] if isinstance(v, int | float))
        if value is None and "days" in data:
            value = sum(v for v in (data["days"] or {}).values() if isinstance(v, int | float))
        if value in (None, "", 0) or isinstance(value, bool):
            return None
        summary = {"label": str(self.title), "value": value}
        if data.get("unit"):
            summary["unit"] = str(data["unit"])
        return summary

    def to_representation(self, data: dict) -> dict:
        return {
            "id": self.id,
            "type": self.type,
            "audience": self.audience,
            "order": self.order,
            "title": str(self.title),
            "description": str(self.description),
            "background_image": self.get_background_image(),
            "summary": self.get_summary(data),
            "data": data,
        }


class CountStat(BaseStat):
    """A NUMBER stat that counts a queryset; hidden when the count is 0."""

    abstract = True
    type = StatType.NUMBER

    @abc.abstractmethod
    def get_queryset(self, ctx: StatContext):
        """Rows of ctx.user within [ctx.start, ctx.end)."""

    def compute(self, ctx: StatContext) -> dict | None:
        count = self.get_queryset(ctx).count()
        return {"value": count} if count else None
