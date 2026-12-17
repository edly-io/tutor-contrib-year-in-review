"""
Public sharing of a user's review.

Nothing is public, and no id exists, until the user shares. A user turns sharing on for the
review year that is shown (`enable_sharing`, `POST /api/year-in-review/v1/me/share/enable/`):
their LMS row of that year (`UserYearReview`, service "lms") gets a random `share_id` and then
serves a public review at `/year-in-review/shared/<share_id>/` (HTML page with social meta tags,
see `views.py`) and `/api/year-in-review/v1/shared/<share_id>/` (JSON for the MFE's public
route). `share_id` is random: the URL says nothing about the user.

The public review is built from stored results only (never computed on request, never enqueued),
filtered like the private one (DISABLED_STATS, `is_available()`, `is_enabled(user, site)`, empty
rules) and without the stats whose `public` is False. It names the owner by first name only.
"""

from __future__ import annotations

import uuid

from django.conf import settings
from django.db import router, transaction
from django.urls import reverse
from django.utils import timezone

from .conf import Config, get_config
from .models import UserYearReview
from .registry import get_stats
from .services import load_results, review_period, user_timezone
from .stats.base import Service

SHARE_SERVICE = Service.LMS  # the row that holds the share state of a user's year
SUMMARY_SEPARATOR = " · "


def sharing_available(config: Config) -> bool:
    return config.enabled and config.sharing_enabled


def shareable_year(user, site=None, now=None) -> int | None:
    """The review year `user` can share now: the one shown, when the feature and sharing are on."""
    config = get_config(site)
    if not sharing_available(config):
        return None
    period = review_period(config, now or timezone.now(), user_timezone(user))
    return period.year if period else None


def _absolute(path: str, request=None) -> str:
    if request is not None:
        return request.build_absolute_uri(path)
    return f"{(getattr(settings, 'LMS_ROOT_URL', '') or '').rstrip('/')}{path}"


def share_page_url(share_id, request=None) -> str:
    """Absolute URL of the public page (what users post: crawlers read its meta tags)."""
    return _absolute(reverse("year_in_review:shared_page", kwargs={"share_id": share_id}), request)


def share_state(user, year: int, available: bool, request=None) -> dict:
    """
    {"available", "enabled", "share_url"} of `user`'s review of `year` (the `share` block of `me/`).

    `available`: whether the user may share now; `enabled`: whether they shared it (`is_shared`);
    `share_url`: the public page, only while both are true (the link works).
    """
    row = UserYearReview.objects.filter(user=user, year=year, service=SHARE_SERVICE).only("share_id", "is_shared")
    row = row.first()
    enabled = bool(row and row.is_shared and row.share_id)
    url = share_page_url(row.share_id, request) if enabled and available else None
    return {"available": available, "enabled": enabled, "share_url": url}


def enable_sharing(user, year: int) -> UserYearReview:
    """
    Make `user`'s review of `year` public: `is_shared` True and, the first time, a random `share_id`.

    Creates the LMS row when missing (without results: they are computed as usual). Locked, so
    concurrent calls make one id; calling it again keeps the same id (the same link).
    """
    with transaction.atomic(using=router.db_for_write(UserYearReview)):
        row, _ = UserYearReview.objects.select_for_update().get_or_create(
            user=user, year=year, service=SHARE_SERVICE, defaults={"results": {}, "updated_at": timezone.now()}
        )
        changed = []
        if row.share_id is None:
            row.share_id = uuid.uuid4()
            changed.append("share_id")
        if not row.is_shared:
            row.is_shared = True
            changed.append("is_shared")
        if changed:
            row.save(update_fields=changed)
    return row


def disable_sharing(user, year: int) -> None:
    """
    Stop sharing `user`'s review of `year` (not offered in the MFE; e.g. from a Django shell).

    The id is kept: sharing again gives the same link.
    """
    UserYearReview.objects.filter(user=user, year=year, service=SHARE_SERVICE).update(is_shared=False)


def owner_first_name(user) -> str | None:
    """First word of the profile name (edx-platform), else `first_name`, else None. Nothing else."""
    try:
        profile_name = (getattr(user.profile, "name", "") or "").strip()
    except Exception:  # noqa: BLE001 - no profile (RelatedObjectDoesNotExist) or no profile model
        profile_name = ""
    if profile_name:
        return profile_name.split()[0]
    first_name = (getattr(user, "first_name", "") or "").strip()
    return first_name.split()[0] if first_name else None


def get_shared_row(share_id, site=None) -> UserYearReview | None:
    """The shared LMS row with this id, when sharing is on for the site and the owner is active."""
    if share_id in (None, ""):
        return None  # never matches the rows that were not shared (NULL share_id)
    if not isinstance(share_id, uuid.UUID):
        try:
            share_id = uuid.UUID(str(share_id))
        except (TypeError, ValueError):
            return None
    if not sharing_available(get_config(site)):
        return None
    row = (
        UserYearReview.objects.select_related("user")
        .filter(share_id=share_id, is_shared=True, service=SHARE_SERVICE)
        .first()
    )
    if row is None or not row.user.is_active:
        return None
    return row


def build_public_review(share_id, site=None) -> dict | None:
    """
    The public review of the shared row `share_id`, or None (not shared, unknown, sharing off).

    Stored results only, in `build_review`'s order: no stat is computed and nothing is enqueued.
    """
    row = get_shared_row(share_id, site)
    if row is None:
        return None
    user = row.user
    config = get_config(site)
    stored = load_results(user, row.year)
    cards = []
    for stat in get_stats(config):
        if not stat.public or not stat.is_enabled(user, site):
            continue
        data = (stored.get(stat.id) or {}).get("data")
        if data is not None and not stat.is_empty(data):
            cards.append(stat.to_representation(data))
    return {
        "enabled": True,
        "available": True,
        "public": True,
        "year": row.year,
        "owner": {"first_name": owner_first_name(user)},
        "stats": cards,
        "pending": [],
        "theme": config.theme,
    }


def _format_number(value) -> str:
    if isinstance(value, bool):
        return str(value)
    if isinstance(value, int) or (isinstance(value, float) and value.is_integer()):
        return f"{int(value):,}"
    if isinstance(value, float):
        return f"{value:,.1f}"
    return str(value)


def summary_lines(review: dict) -> list[str]:
    """One "Label: value unit" line per stat summary of a review payload."""
    lines = []
    for card in review.get("stats") or []:
        summary = card.get("summary") or {}
        label, value = str(summary.get("label") or "").strip(), summary.get("value")
        if not label or value in (None, ""):
            continue
        text = f"{label}: {_format_number(value)}"
        if summary.get("unit"):
            text = f"{text} {summary['unit']}"
        lines.append(text)
    return lines


def summary_text(review: dict) -> str:
    """The totals of a review in one line, e.g. "Courses passed: 4 · Days you learned: 104 days"."""
    return SUMMARY_SEPARATOR.join(summary_lines(review))
