from django.contrib import admin

from .models import UserYearReview


@admin.register(UserYearReview)
class UserYearReviewAdmin(admin.ModelAdmin):
    list_display = ("user_id", "year", "service", "updated_at")
    list_filter = ("year", "service")
    search_fields = ("=user__id",)
    readonly_fields = ("user", "year", "service", "results", "updated_at")

    def has_add_permission(self, request):
        return False
