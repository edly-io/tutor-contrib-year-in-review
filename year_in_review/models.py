"""Stored results of stats: one row per (user, year, service) holding every stat of that service."""

from django.conf import settings
from django.db import models


class UserYearReview(models.Model):
    """
    The computed stats of one user and year, for the stats that run in one service.

    The LMS and the CMS (same database) each write their own row, so they never overwrite each
    other's results. `results` maps a stat id to `{"data": ..., "computed_at": ISO datetime}`;
    `data` is None when the stat had nothing to show, so it is not recomputed on every visit.

    Sharing: `share_id` (random, in the public URL instead of anything that names the user) and
    `is_shared` (the user's choice). Both are empty (NULL, False) until the user shares: the id is
    made the first time they share, and stays the same afterwards. They are read and written on
    the user's LMS row of that year only (`service` "lms"), and the result upserts never change
    them. The CMS row keeps them empty.

    .. no_pii: stores aggregated activity counts and course names only.
    """

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    year = models.PositiveSmallIntegerField()
    service = models.CharField(max_length=8)  # "lms" or "cms": where these stats are computed
    results = models.JSONField(default=dict)
    updated_at = models.DateTimeField()
    # Public page of the review: /year-in-review/shared/<share_id>/, served only while is_shared.
    # NULL until the user shares (unique indexes allow many NULLs; MySQL would allow only one "").
    share_id = models.UUIDField(null=True, blank=True, default=None, unique=True, editable=False)
    is_shared = models.BooleanField(default=False)

    class Meta:
        app_label = "year_in_review"
        constraints = [
            # Also the index used by every read: (user, year) is its prefix.
            models.UniqueConstraint(fields=["user", "year", "service"], name="year_in_review_user_year_service"),
        ]

    def __str__(self):
        return f"{self.user_id} {self.year} {self.service}"
