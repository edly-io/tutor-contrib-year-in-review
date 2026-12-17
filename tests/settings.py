"""Minimal Django settings: the unit tests run without edx-platform."""

SECRET_KEY = "tests-only"
USE_TZ = True
TIME_ZONE = "UTC"
SERVICE_VARIANT = "lms"
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}
INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.auth",
    "django.contrib.staticfiles",
    "year_in_review",
]
ROOT_URLCONF = "tests.urls"
STATIC_URL = "/static/"
TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates", "APP_DIRS": True}]
ALLOWED_HOSTS = ["testserver", "lms.example.com"]
PLATFORM_NAME = "Open Campus"
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
YEAR_IN_REVIEW = {"ENABLED": True}
