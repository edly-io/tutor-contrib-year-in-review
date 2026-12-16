"""REST API for the Year in Review MFE (LMS only)."""

from edx_rest_framework_extensions.auth.jwt.authentication import JwtAuthentication
from edx_rest_framework_extensions.auth.session.authentication import SessionAuthenticationAllowInactiveUser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from year_in_review.services import build_review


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
          "pending": ["library_publishes"]   # being computed by another service; poll again later
        }
    """

    authentication_classes = (JwtAuthentication, SessionAuthenticationAllowInactiveUser)
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        review = build_review(request.user, site=getattr(request, "site", None))
        response = Response(review)
        response["Cache-Control"] = "private, no-store"
        return response
