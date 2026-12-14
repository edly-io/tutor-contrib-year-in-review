"""Stored results of stats, one row per (user, year, stat)."""

from django.conf import settings
from django.db import models


class UserYearReview(models.Model):
    """
    The computed data of one stat for one user and year.

    Written by the service that runs the stat (LMS or CMS, same database) and read by the LMS API.
    `payload` is None when the stat had nothing to show, so it is not recomputed on every visit.

    .. no_pii: stores aggregated activity counts and course names only.
    """

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    year = models.PositiveSmallIntegerField()
    stat_id = models.CharField(max_length=100)
    payload = models.JSONField(null=True, blank=True)
    computed_at = models.DateTimeField()

    class Meta:
        app_label = "year_in_review"
        constraints = [
            models.UniqueConstraint(fields=["user", "year", "stat_id"], name="year_in_review_user_year_stat"),
        ]
        indexes = [models.Index(fields=["user", "year"], name="year_in_review_user_year")]

    def __str__(self):
        return f"{self.user_id} {self.year} {self.stat_id}"
