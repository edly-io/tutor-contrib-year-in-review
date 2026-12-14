"""Minimal Django settings: the unit tests run without edx-platform."""

SECRET_KEY = "tests-only"
USE_TZ = True
TIME_ZONE = "UTC"
SERVICE_VARIANT = "lms"
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}
INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.auth",
    "year_in_review",
]
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
YEAR_IN_REVIEW = {"ENABLED": True}
