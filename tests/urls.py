"""The plugin's LMS URLs, mounted as edx-platform does (edx_django_utils plugin URL patterns)."""

from edx_django_utils.plugins import get_plugin_url_patterns

urlpatterns = get_plugin_url_patterns("lms.djangoapp")
