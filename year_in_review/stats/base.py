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
- Return None from `compute()` when there is nothing to show; the card is then left out.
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

    @classmethod
    def is_abstract(cls) -> bool:
        return bool(cls.__dict__.get("abstract", False)) or inspect.isabstract(cls)

    def is_enabled(self, user, site=None) -> bool:
        """Whether this user sees this stat on this site. Default: everyone."""
        return True

    @abc.abstractmethod
    def compute(self, ctx: StatContext) -> dict | None:
        """Return the stat's data for ctx.user over [ctx.start, ctx.end), or None to hide it."""

    def to_representation(self, data: dict) -> dict:
        return {
            "id": self.id,
            "type": self.type,
            "audience": self.audience,
            "order": self.order,
            "title": str(self.title),
            "description": str(self.description),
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
