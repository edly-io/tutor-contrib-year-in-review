"""
The platform's name and logo, sent with the review (`branding`) for the MFE and the shared page.

- platform_name: THEME `platform_name`, else the site's PLATFORM_NAME (SiteConfiguration, then
  settings), so a multi-site platform gets each site's name.
- logo_url: the logo the LMS pages show (edx-platform's `branding.api.get_logo_url`: site
  configuration `logo_image_url`, settings LOGO_URL, or the theme's images/logo.png), absolute.

The MFE uses `logo_url` as the last logo to try, after THEME `logo_url` and its own LOGO_URL /
LOGO_WHITE_URL, and shows `platform_name` as text when no logo loads.
"""

from __future__ import annotations

import logging

from django.conf import settings

log = logging.getLogger(__name__)


def _absolute(url: str, request=None) -> str:
    if not url or not url.startswith("/") or url.startswith("//"):
        return url
    if request is not None:
        return request.build_absolute_uri(url)
    return f"{(getattr(settings, 'LMS_ROOT_URL', '') or '').rstrip('/')}{url}"


def platform_name(theme: dict | None = None) -> str:
    name = (theme or {}).get("platform_name")
    if name:
        return name
    default = getattr(settings, "PLATFORM_NAME", "") or ""
    try:
        from openedx.core.djangoapps.site_configuration import helpers  # edx-platform only

        return helpers.get_value("PLATFORM_NAME", default) or default
    except ImportError:
        return default
    except Exception:  # a broken site configuration must not break the review
        log.exception("year_in_review: could not read PLATFORM_NAME from the site configuration")
        return default


def platform_logo_url(request=None) -> str | None:
    try:
        from lms.djangoapps.branding.api import get_logo_url  # edx-platform (LMS) only

        url = get_logo_url(is_secure=request.is_secure() if request is not None else True)
    except ImportError:
        url = getattr(settings, "LOGO_URL", "") or ""
    except Exception:
        log.exception("year_in_review: could not get the platform logo")
        return None
    return _absolute(str(url), request) or None


def get_branding(theme: dict | None = None, request=None) -> dict:
    return {"platform_name": platform_name(theme), "logo_url": platform_logo_url(request)}
