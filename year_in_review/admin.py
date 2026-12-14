from django.contrib import admin

from .models import UserYearReview


@admin.register(UserYearReview)
class UserYearReviewAdmin(admin.ModelAdmin):
    list_display = ("user_id", "year", "stat_id", "computed_at")
    list_filter = ("year", "stat_id")
    search_fields = ("=user__id", "stat_id")
    readonly_fields = ("user", "year", "stat_id", "payload", "computed_at")

    def has_add_permission(self, request):
        return False
