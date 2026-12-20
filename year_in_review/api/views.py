"""REST API for the Year in Review MFE (LMS only)."""

from edx_rest_framework_extensions.auth.jwt.authentication import JwtAuthentication
from edx_rest_framework_extensions.auth.session.authentication import SessionAuthenticationAllowInactiveUser
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from year_in_review.branding import get_branding
from year_in_review.conf import get_config
from year_in_review.services import build_review
from year_in_review.sharing import (
    build_public_review,
    enable_sharing,
    share_page_url,
    share_state,
    shareable_year,
    sharing_available,
)


def _private(response: Response) -> Response:
    response["Cache-Control"] = "private, no-store"
    return response


class MyYearInReviewView(APIView):
    """
    GET /api/year-in-review/v1/me/

    The requesting user's review for the current site. `enabled` is the feature switch (settings
    and SiteConfiguration `ENABLED`), so other apps (e.g. a dashboard) can tell whether to offer
    the review at all. When disabled: {"enabled": false, "available": false}; enabled but outside
    the review window: {"enabled": true, "available": false}. Otherwise:

        {
          "enabled": true, "available": true, "year": 2026,
          "window": {"start": "2026-12-01", "end": "2027-01-31"},
          "timezone": "Asia/Karachi",
          "stats": [{"id", "type", "audience", "order", "title", "description", "data"}, ...],
          "pending": ["library_publishes"],   # being computed by another service; poll again later
          "share": {"available": true, "enabled": false, "share_url": null}
        }

    `share.available`: whether the user may share now (sharing on for the site, active account);
    `share.enabled`: whether they shared this year (see `share/enable/`); `share.share_url`: the
    public page, only while both are true. Reading this never creates a share id.
    """

    authentication_classes = (JwtAuthentication, SessionAuthenticationAllowInactiveUser)
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        site = getattr(request, "site", None)
        review = build_review(request.user, site=site)
        if review.get("available"):
            available = request.user.is_active and sharing_available(get_config(site))
            review["share"] = share_state(request.user, review["year"], available, request)
            review["branding"] = get_branding(review.get("theme"), request)
        return _private(Response(review))


class EnableSharingView(APIView):
    """
    POST /api/year-in-review/v1/me/share/enable/  (no body)

    Shares the requesting user's review of the year shown now: sets `is_shared` and, the first
    time, makes its random `share_id`. Idempotent: calling it again returns the same link.

        {"enabled": true, "share_url": "https://lms.example.com/year-in-review/shared/<uuid>/"}

    Only the signed-in user's own review: the user comes from the JWT or the session, and no user
    or id parameter is read. Session and JWT-cookie requests need the CSRF token (the MFE's
    authenticated HTTP client sends it). 401/403 without a login; 404 when the review cannot be
    shared now (feature or sharing off, outside the window, inactive account).
    """

    authentication_classes = (JwtAuthentication, SessionAuthenticationAllowInactiveUser)
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        year = shareable_year(request.user, site=getattr(request, "site", None)) if request.user.is_active else None
        if year is None:
            return _private(
                Response({"detail": "Your year in review cannot be shared now."}, status=status.HTTP_404_NOT_FOUND)
            )
        row = enable_sharing(request.user, year)
        return _private(Response({"enabled": True, "share_url": share_page_url(row.share_id, request)}))


class SharedYearInReviewView(APIView):
    """
    GET /api/year-in-review/v1/shared/<share_id>/  (no login)

    A review its owner shared, built from stored results only:

        {
          "enabled": true, "available": true, "public": true, "year": 2026,
          "owner": {"first_name": "Alex"},   # or null; nothing else about the user
          "stats": [...], "pending": [], "theme": {...},
          "branding": {"platform_name": "...", "logo_url": "https://..."}
        }

    404 when the id is unknown, the review is not shared, or the feature or sharing is off for the
    site. Never cached (`no-store`), so a review stops being visible as soon as its owner stops
    sharing it.
    """

    authentication_classes = ()  # anonymous: no session or token is read
    permission_classes = (AllowAny,)

    def get(self, request, share_id):
        review = build_public_review(share_id, site=getattr(request, "site", None))
        if review is None:
            response = Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
            response["Cache-Control"] = "no-store"
            return response
        review["branding"] = get_branding(review.get("theme"), request)
        response = Response(review)
        response["Cache-Control"] = "no-store"  # unsharing must take effect at once
        return response
