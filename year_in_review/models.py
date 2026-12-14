"""Stored results of stats: one row per (user, year, service) holding every stat of that service."""

from django.conf import settings
from django.db import models


class UserYearReview(models.Model):
    """
    The computed stats of one user and year, for the stats that run in one service.

    The LMS and the CMS (same database) each write their own row, so they never overwrite each
    other's results. `results` maps a stat id to `{"data": ..., "computed_at": ISO datetime}`;
    `data` is None when the stat had nothing to show, so it is not recomputed on every visit.

    .. no_pii: stores aggregated activity counts and course names only.
    """

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    year = models.PositiveSmallIntegerField()
    service = models.CharField(max_length=8)  # "lms" or "cms": where these stats are computed
    results = models.JSONField(default=dict)
    updated_at = models.DateTimeField()

    class Meta:
        app_label = "year_in_review"
        constraints = [
            # Also the index used by every read: (user, year) is its prefix.
            models.UniqueConstraint(fields=["user", "year", "service"], name="year_in_review_user_year_service"),
        ]

    def __str__(self):
        return f"{self.user_id} {self.year} {self.service}"
