"""
Built-in author stats. Available to every user; a user with no authoring activity gets no cards
(compute() returns None).
"""

from __future__ import annotations

from django.utils.translation import gettext_lazy as _

from .base import Audience, BaseStat, CountStat, Service, StatType

MAX_LIST_ITEMS = 20


class CourseTeamRoles(BaseStat):
    """Courses whose team the user joined this year (course access roles granted)."""

    id = "course_team_roles"
    required_apps = ("common.djangoapps.student",)
    title = _("Course teams you joined")
    type = StatType.LIST
    audience = Audience.AUTHOR
    order = 200

    def compute(self, ctx):
        from common.djangoapps.student.models import CourseAccessRoleHistory
        from openedx.core.djangoapps.content.course_overviews.models import CourseOverview

        rows = (
            CourseAccessRoleHistory.objects.filter(
                user=ctx.user, action_type="created", created__gte=ctx.start, created__lt=ctx.end
            )
            .order_by("created")
            .values_list("course_id", "role")
        )
        roles_by_course: dict = {}
        for course_id, role in rows:
            if course_id:  # org-wide roles have no course
                roles_by_course.setdefault(course_id, set()).add(role)
        if not roles_by_course:
            return None
        names = dict(
            CourseOverview.objects.filter(id__in=list(roles_by_course)[:MAX_LIST_ITEMS]).values_list(
                "id", "display_name"
            )
        )
        items = [
            {"id": str(course_id), "label": names.get(course_id) or str(course_id), "roles": sorted(roles)}
            for course_id, roles in list(roles_by_course.items())[:MAX_LIST_ITEMS]
        ]
        return {"value": len(roles_by_course), "items": items}


class LibraryPublishes(CountStat):
    """Times the user published a (v2) content library. Runs in the CMS."""

    id = "library_publishes"
    required_apps = ("openedx_learning.apps.authoring.publishing",)
    title = _("Library publishes")
    audience = Audience.AUTHOR
    service = Service.CMS
    order = 210

    def get_queryset(self, ctx):
        from openedx_learning.api.authoring_models import PublishLog

        return PublishLog.objects.filter(published_by=ctx.user, published_at__gte=ctx.start, published_at__lt=ctx.end)
