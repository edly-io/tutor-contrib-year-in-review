import logging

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
                # urls.py mounts the API under api/year-in-review/ and the public share page
                # under year-in-review/shared/ (one URL config per project type).
                PluginURLs.REGEX: r"^",
                PluginURLs.RELATIVE_PATH: "urls",
            },
        },
        PluginSettings.CONFIG: {
            LMS: {"common": {PluginSettings.RELATIVE_PATH: "settings.common"}},
            CMS: {"common": {PluginSettings.RELATIVE_PATH: "settings.common"}},
        },
    }

    def ready(self):
        from . import tasks  # noqa: F401 - register Celery tasks
        from .recompute import connect_signals
        from .registry import autodiscover

        autodiscover()
        # Stats' `recompute_on` signals -> debounced recompute of stored reviews (see recompute.py).
        try:
            connect_signals()
        except Exception:  # noqa: BLE001 - e.g. duplicate stat ids: reported by the API, must not stop the service
            logging.getLogger(__name__).exception("year_in_review: could not connect the recompute signals")
