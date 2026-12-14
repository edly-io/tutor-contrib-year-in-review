from django.urls import path

from .views import MyYearInReviewView

app_name = "year_in_review"

urlpatterns = [
    path("v1/me/", MyYearInReviewView.as_view(), name="me"),
]
