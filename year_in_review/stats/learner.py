"""
Built-in learner stats, from standard Open edX tables. Available to every user.

edx-platform modules are imported inside the methods: this module is imported in the LMS and the
CMS, and by the unit tests, which run without edx-platform.
"""

from __future__ import annotations

from django.utils.translation import gettext_lazy as _

from .activity import daily_counts, longest_streak, monthly_totals
from .base import BaseStat, CountStat, StatContext, StatType

MAX_LIST_ITEMS = 20

# Signals after which the stats recompute (see BaseStat.recompute_on), checked in the LMS.
ON_COMPLETION = (("django.db.models.signals.post_save", "completion.BlockCompletion"),)
ON_ENROLLMENT = ("openedx_events.learning.signals.COURSE_ENROLLMENT_CREATED",)
ON_PASSING = ("openedx_events.learning.signals.COURSE_PASSING_STATUS_UPDATED",)
ON_CERTIFICATE = ("openedx_events.learning.signals.CERTIFICATE_CREATED",)


def completion_timestamps(ctx: StatContext) -> list:
    """When ctx.user completed blocks during the year (shared by the activity stats)."""

    def query():
        from completion.models import BlockCompletion

        return list(
            BlockCompletion.objects.filter(
                user=ctx.user, completion__gte=1.0, modified__gte=ctx.start, modified__lt=ctx.end
            ).values_list("modified", flat=True)
        )

    return ctx.memoize("completion_timestamps", query)


def activity_by_day(ctx: StatContext):
    return ctx.memoize("activity_by_day", lambda: daily_counts(completion_timestamps(ctx), ctx.tz))


class CoursesEnrolled(BaseStat):
    id = "courses_enrolled"
    required_apps = ("common.djangoapps.student",)
    recompute_on = ON_ENROLLMENT
    title = _("Courses you joined")
    type = StatType.LIST
    order = 10

    def compute(self, ctx):
        from common.djangoapps.student.models import CourseEnrollment

        enrollments = CourseEnrollment.objects.filter(user=ctx.user, created__gte=ctx.start, created__lt=ctx.end)
        count = enrollments.count()
        if not count:
            return None
        items = [
            {"id": str(course_id), "label": name or str(course_id)}
            for course_id, name in enrollments.order_by("created").values_list("course_id", "course__display_name")[
                :MAX_LIST_ITEMS
            ]
        ]
        return {"value": count, "items": items}


class UnitsCompleted(BaseStat):
    id = "units_completed"
    required_apps = ("completion",)
    recompute_on = ON_COMPLETION
    title = _("Learning activities completed")
    order = 20

    def compute(self, ctx):
        count = len(completion_timestamps(ctx))
        return {"value": count} if count else None


class CoursesPassed(CountStat):
    id = "courses_passed"
    required_apps = ("lms.djangoapps.grades",)
    recompute_on = ON_PASSING
    title = _("Courses passed")
    order = 30

    def get_queryset(self, ctx):
        from lms.djangoapps.grades.models import PersistentCourseGrade

        return PersistentCourseGrade.objects.filter(
            user_id=ctx.user.id, passed_timestamp__gte=ctx.start, passed_timestamp__lt=ctx.end
        )


class CertificatesEarned(CountStat):
    id = "certificates_earned"
    required_apps = ("lms.djangoapps.certificates",)
    recompute_on = ON_CERTIFICATE
    title = _("Certificates earned")
    order = 40

    def get_queryset(self, ctx):
        from lms.djangoapps.certificates.models import GeneratedCertificate

        return GeneratedCertificate.eligible_available_certificates.filter(
            user=ctx.user, created_date__gte=ctx.start, created_date__lt=ctx.end
        )


class ActiveDays(BaseStat):
    id = "active_days"
    required_apps = ("completion",)
    recompute_on = ON_COMPLETION
    title = _("Days you learned")
    order = 50

    def compute(self, ctx):
        days = len(activity_by_day(ctx))
        return {"value": days, "unit": "days"} if days else None


class LongestStreak(BaseStat):
    id = "longest_streak"
    required_apps = ("completion",)
    recompute_on = ON_COMPLETION
    title = _("Longest learning streak")
    order = 60

    def compute(self, ctx):
        length, first, last = longest_streak(activity_by_day(ctx))
        if length < 2:
            return None
        return {"value": length, "unit": "days", "start": first.isoformat(), "end": last.isoformat()}


class ActivityByMonth(BaseStat):
    id = "activity_by_month"
    required_apps = ("completion",)
    recompute_on = ON_COMPLETION
    title = _("Your year, month by month")
    type = StatType.BARS
    order = 70

    def compute(self, ctx):
        totals = monthly_totals(activity_by_day(ctx), ctx.year)
        if not any(totals):
            return None
        return {
            "labels": [f"{ctx.year}-{month:02d}" for month in range(1, 13)],
            "values": totals,
            "highlight_index": totals.index(max(totals)),
        }


class ActivityHeatmap(BaseStat):
    id = "activity_heatmap"
    required_apps = ("completion",)
    recompute_on = ON_COMPLETION
    title = _("Your learning calendar")
    type = StatType.HEATMAP
    order = 80

    def compute(self, ctx):
        counts = activity_by_day(ctx)
        if not counts:
            return None
        return {"days": {day.isoformat(): count for day, count in sorted(counts.items())}}
