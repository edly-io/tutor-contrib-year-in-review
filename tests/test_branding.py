import pytest
from django.test import RequestFactory, override_settings

from year_in_review.branding import get_branding, platform_logo_url, platform_name
from year_in_review.conf import clean_theme


@override_settings(PLATFORM_NAME="My Open edX")
def test_platform_name_from_theme_else_settings():
    assert platform_name({"platform_name": "Toastmasters International"}) == "Toastmasters International"
    assert platform_name({}) == "My Open edX"
    assert platform_name(None) == "My Open edX"


@override_settings(LOGO_URL="/static/images/logo.png", LMS_ROOT_URL="https://lms.example.com")
def test_logo_is_absolute():
    assert platform_logo_url() == "https://lms.example.com/static/images/logo.png"
    request = RequestFactory().get("/", HTTP_HOST="testserver")
    assert platform_logo_url(request) == "http://testserver/static/images/logo.png"


@override_settings(LOGO_URL="https://cdn.example.com/logo.svg")
def test_absolute_logo_kept_and_no_logo_is_none():
    assert platform_logo_url() == "https://cdn.example.com/logo.svg"
    with override_settings(LOGO_URL=""):
        assert platform_logo_url() is None


@override_settings(PLATFORM_NAME="Campus", LOGO_URL="https://cdn.example.com/logo.svg")
def test_get_branding():
    assert get_branding({}) == {"platform_name": "Campus", "logo_url": "https://cdn.example.com/logo.svg"}


@pytest.mark.parametrize(
    ("value", "expected"),
    [(" Toastmasters ", "Toastmasters"), ("x" * 150, "x" * 100), ("", None), (42, None)],
)
def test_theme_platform_name(value, expected):
    assert clean_theme({"platform_name": value}).get("platform_name") == expected
