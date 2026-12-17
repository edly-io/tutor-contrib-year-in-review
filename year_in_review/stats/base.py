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
- `background_image` is the picture behind the stat's story card, `illustration` the name of a
  built-in MFE illustration used when there is no picture; `get_summary()` is its line on the
  final summary card (custom stats included).
- `recompute_on` lists the signals after which a user's stored result is stale; the plugin then
  recomputes it (debounced, see `year_in_review.recompute`). `users_from_signal()` says whose.
- `public = False` keeps a stat off the public page of a shared review (see `year_in_review.sharing`).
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
    PAIR = "pair"  # {"values": [{"label": str, "value": number}, ...]} (2-3 parts, e.g. given/received)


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
    # MFE's built-in illustration (`illustration`, else the one for this stat id or type).
    background_image: str = ""
    # Name of a built-in MFE illustration (e.g. "microphone", "chat", "badge", "certificate",
    # "clipboard", "people"), used when there is no `background_image`. Empty: the art for this
    # stat id, else for its type.
    illustration: str = ""
    # Signals after which this stat's stored result for a user is stale. Each item is either the
    # dotted path of a Signal (an openedx-events OpenEdxPublicSignal, or any Django Signal), or a
    # (signal path, sender) tuple, where sender is "app_label.ModelName" or a class. Django model
    # signals (post_save...) need a sender. See `users_from_signal()` and `year_in_review.recompute`.
    recompute_on: tuple = ()
    # Shown on the public page of a review its user shared. False: only the user sees this stat.
    public: bool = True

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

    @classmethod
    def users_from_signal(cls, signal, sender, **kwargs) -> set[int]:
        """
        Ids of the users whose review this signal changes. Called for every signal of `recompute_on`:
        keep it cheap (no queries if possible).

        Default: the `user` / `user_id` keyword arguments (a user or an id), `instance.user_id`
        (model signals), and the `user` (`.id`) or `user_id` of openedx-events data (e.g.
        `certificate.user.id`). Override it for models with other fields (e.g. sender and receiver).
        """
        if kwargs.get("raw"):  # loaddata: not a real change
            return set()
        ids: set[int] = set()
        for key in ("user", "user_id"):
            _add_user_id(ids, kwargs.get(key))
        instance = kwargs.get("instance")
        if instance is not None:
            _add_user_id(ids, getattr(instance, "user_id", None))
        for key, value in kwargs.items():
            if key in ("signal", "sender", "instance", "metadata", "user", "user_id") or value is None:
                continue
            if isinstance(value, str | bytes | int | float | bool | dict | list | tuple):
                continue
            # openedx-events data classes: CertificateData.user (UserData), PersistentCourseGradeData.user_id...
            user_id = getattr(value, "user_id", None)
            # `.user` only when there is no `user_id`: on a model it would be a query.
            _add_user_id(ids, user_id if user_id is not None else getattr(value, "user", None))
        return ids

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
            values = data["values"] or []
            if values and all(isinstance(v, dict) for v in values):  # pair: [{"label", "value"}, ...]
                return not any(_number(v.get("value")) for v in values)
            return not any(values)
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

        Default: `value` (number or text), the sum of `values` (bars) or of `days` (heatmap). A pair
        (`values` of `{"label", "value"}`) gives every part ("12 given · 8 received") as `value`,
        and the parts as `parts`. Override it for custom data shapes.
        """
        if not isinstance(data, dict):
            return None
        values = data.get("values")
        if isinstance(values, list) and values and all(isinstance(v, dict) for v in values):
            return self.get_pair_summary(values)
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

    def get_pair_summary(self, values: list[dict]) -> dict | None:
        """Summary of a pair: {"label", "value": "12 given · 8 received", "parts": [{"label", "value"}]}."""
        parts = [
            {"label": str(v.get("label") or ""), "value": _number(v.get("value"))}
            for v in values
            if isinstance(v.get("value"), int | float) and not isinstance(v.get("value"), bool)
        ]
        if not any(part["value"] for part in parts):
            return None
        text = " · ".join(f"{_format_number(part['value'])} {part['label']}".strip() for part in parts)
        return {"label": str(self.title), "value": text, "parts": parts}

    def to_representation(self, data: dict) -> dict:
        return {
            "id": self.id,
            "type": self.type,
            "audience": self.audience,
            "order": self.order,
            "title": str(self.title),
            "description": str(self.description),
            "background_image": self.get_background_image(),
            "illustration": (self.illustration or "").strip() or None,
            "summary": self.get_summary(data),
            "data": data,
        }


def _number(value) -> int | float:
    """A numeric value, 0 for anything else (booleans included)."""
    if isinstance(value, bool) or not isinstance(value, int | float):
        return 0
    return value


def _format_number(value: int | float) -> str:
    return f"{value:,}" if isinstance(value, int) or float(value).is_integer() else f"{value:,.1f}"


def _add_user_id(ids: set[int], value) -> None:
    """Add a user id given as an int, a user (`.id`) or openedx-events UserData (`.id`)."""
    if value is None or isinstance(value, bool):
        return
    if isinstance(value, int):
        ids.add(value)
        return
    if isinstance(value, str):
        if value.isdigit():
            ids.add(int(value))
        return
    user_id = getattr(value, "id", None)
    if isinstance(user_id, int) and not isinstance(user_id, bool):
        ids.add(user_id)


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
