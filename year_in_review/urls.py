"""
LMS URLs of the plugin (registered through `plugin_app` in apps.py, namespace "year_in_review"):

- /api/year-in-review/...                 the REST API (api/urls.py)
- /year-in-review/shared/<share_id>/      public page of a shared review (social preview meta tags)
"""

from django.urls import include, path

from .api.urls import urlpatterns as api_urlpatterns
from .views import shared_review_page

urlpatterns = [
    path("api/year-in-review/", include(api_urlpatterns)),
    path("year-in-review/shared/<uuid:share_id>/", shared_review_page, name="shared_page"),
]
