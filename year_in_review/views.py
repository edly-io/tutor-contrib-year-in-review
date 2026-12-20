"""
Public page of a shared review: GET /year-in-review/shared/<share_id>/ (LMS, no login).

This is the URL users post. Social networks' crawlers do not run the MFE's JavaScript, so this
small server-rendered page carries the Open Graph and Twitter card tags (title with the owner's
first name, the totals, an image); people are sent on to the story in the MFE
(`{MFE_URL}shared/<share_id>`).
"""

from __future__ import annotations

from django.conf import settings
from django.http import Http404, HttpResponse
from django.template.loader import render_to_string
from django.templatetags.static import static
from django.utils.translation import gettext as _
from django.views.decorators.http import require_GET

from .branding import platform_name
from .conf import get_config
from .sharing import build_public_review, share_page_url, summary_lines, summary_text

SHARE_IMAGE = "year_in_review/share.png"  # 1200x630, see tools/share_image.py
SHARE_IMAGE_SIZE = (1200, 630)


def _absolute(request, url: str) -> str:
    return url if url.startswith(("https://", "http://")) else request.build_absolute_uri(url)


def page_title(first_name: str | None, year: int) -> str:
    if first_name:
        return _("%(name)s's %(year)s in review") % {"name": first_name, "year": year}
    return _("A %(year)s in review") % {"year": year}


def story_url(mfe_url: str, share_id) -> str | None:
    """The MFE's public route for this review, or None when MFE_URL is not set."""
    if not mfe_url:
        return None
    return f"{mfe_url.rstrip('/')}/shared/{share_id}"


@require_GET
def shared_review_page(request, share_id):
    site = getattr(request, "site", None)
    review = build_public_review(share_id, site=site)
    if review is None:
        raise Http404("This year in review is not shared.")

    first_name = review["owner"]["first_name"]
    title = page_title(first_name, review["year"])
    hero = review["theme"].get("hero_image_url")
    context = {
        "title": title,
        "description": summary_text(review) or _("A year of learning, in review."),
        "totals": summary_lines(review),
        "image_url": _absolute(request, hero or static(SHARE_IMAGE)),
        "image_size": None if hero else SHARE_IMAGE_SIZE,
        "image_alt": title,
        "page_url": share_page_url(share_id, request),
        "story_url": story_url(get_config(site).mfe_url, share_id),
        "site_name": platform_name(review["theme"]),
        "language": (getattr(request, "LANGUAGE_CODE", "") or settings.LANGUAGE_CODE or "en"),
    }
    # No request context: the page reads nothing from the session or the user.
    response = HttpResponse(render_to_string("year_in_review/shared.html", context))
    response["Cache-Control"] = "no-store"  # unsharing must take effect at once (no browser/proxy copy)
    # Public by the user's choice, for the people they share it with: not for search engines.
    response["X-Robots-Tag"] = "noindex"
    return response
