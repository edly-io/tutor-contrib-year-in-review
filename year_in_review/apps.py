from django.apps import AppConfig
from edx_django_utils.plugins import PluginSettings, PluginURLs

LMS = "lms.djangoapp"
CMS = "cms.djangoapp"


class YearInReviewConfig(AppConfig):
    name = "year_in_review"
    verbose_name = "Year in Review"
    default_auto_field = "django.db.models.BigAutoField"

    plugin_app = {
        PluginURLs.CONFIG: {
            LMS: {
                PluginURLs.NAMESPACE: "year_in_review",
                PluginURLs.REGEX: r"^api/year-in-review/",
                PluginURLs.RELATIVE_PATH: "api.urls",
            },
        },
        PluginSettings.CONFIG: {
            LMS: {"common": {PluginSettings.RELATIVE_PATH: "settings.common"}},
            CMS: {"common": {PluginSettings.RELATIVE_PATH: "settings.common"}},
        },
    }

    def ready(self):
        from . import tasks  # noqa: F401 - register Celery tasks
        from .registry import autodiscover

        autodiscover()
