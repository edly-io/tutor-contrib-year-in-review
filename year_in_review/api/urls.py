from django.urls import path

from .views import EnableSharingView, MyYearInReviewView, SharedYearInReviewView

app_name = "year_in_review"

# Mounted under /api/year-in-review/ by year_in_review/urls.py.
urlpatterns = [
    path("v1/me/", MyYearInReviewView.as_view(), name="me"),
    path("v1/me/share/enable/", EnableSharingView.as_view(), name="share_enable"),
    path("v1/shared/<uuid:share_id>/", SharedYearInReviewView.as_view(), name="shared"),
]
