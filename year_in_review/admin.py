from django.contrib import admin

from .models import UserYearReview


@admin.register(UserYearReview)
class UserYearReviewAdmin(admin.ModelAdmin):
    list_display = ("user_id", "year", "service", "is_shared", "updated_at")
    list_filter = ("year", "service", "is_shared")
    search_fields = ("=user__id",)
    readonly_fields = ("user", "year", "service", "results", "updated_at", "share_id", "is_shared")

    def has_add_permission(self, request):
        return False
