"""
Configuration: Django settings `YEAR_IN_REVIEW` (defaults below), overridden per site by the
SiteConfiguration key `YEAR_IN_REVIEW`.

- Scalar keys: the site value wins.
- DISABLED_STATS: a stat disabled in either place is disabled (union).
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field

from django.conf import settings

log = logging.getLogger(__name__)

SETTINGS_NAME = "YEAR_IN_REVIEW"
SITE_CONFIGURATION_KEY = "YEAR_IN_REVIEW"

DEFAULTS = {
    "ENABLED": False,
    "WINDOW_START": "12-01",
    "WINDOW_END": "01-31",
    "DISABLED_STATS": [],
    "SNAPSHOT_TTL": 86400,
    "CMS_QUEUE": "edx.cms.core.default",
    "MFE_URL": "",
}


@dataclass(frozen=True)
class Config:
    enabled: bool
    window_start: str
    window_end: str
    disabled_stats: frozenset[str] = field(default_factory=frozenset)
    snapshot_ttl: int = 86400
    cms_queue: str = "edx.cms.core.default"
    mfe_url: str = ""

    def is_stat_disabled(self, stat_id: str) -> bool:
        return stat_id in self.disabled_stats


def get_settings_values() -> dict:
    return {**DEFAULTS, **(getattr(settings, SETTINGS_NAME, None) or {})}


def get_site_values(site=None) -> dict:
    """
    Return the site's `YEAR_IN_REVIEW` SiteConfiguration dict ({} when none).

    With `site`, read that site's configuration; without, the current request's site.
    """
    try:
        if site is not None:
            configuration = getattr(site, "configuration", None)
            value = configuration.get_value(SITE_CONFIGURATION_KEY, {}) if configuration else {}
        else:
            from openedx.core.djangoapps.site_configuration import helpers  # edx-platform only

            value = helpers.get_value(SITE_CONFIGURATION_KEY, {})
    except ImportError:
        return {}
    except Exception:  # a broken site configuration must not break the page
        log.exception("year_in_review: could not read site configuration")
        return {}
    if not isinstance(value, dict):
        log.warning("year_in_review: SiteConfiguration %s must be a dict; ignoring it", SITE_CONFIGURATION_KEY)
        return {}
    return value


def build_config(settings_values: dict, site_values: dict) -> Config:
    merged = {**settings_values, **{k: v for k, v in site_values.items() if k != "DISABLED_STATS"}}
    disabled = set(settings_values.get("DISABLED_STATS") or []) | set(site_values.get("DISABLED_STATS") or [])
    return Config(
        enabled=bool(merged["ENABLED"]),
        window_start=str(merged["WINDOW_START"]),
        window_end=str(merged["WINDOW_END"]),
        disabled_stats=frozenset(disabled),
        snapshot_ttl=int(merged["SNAPSHOT_TTL"]),
        cms_queue=str(merged["CMS_QUEUE"]),
        mfe_url=str(merged.get("MFE_URL") or ""),
    )


def get_config(site=None) -> Config:
    return build_config(get_settings_values(), get_site_values(site))


def get_service() -> str:
    """'lms' or 'cms': the service this process runs in."""
    variant = (getattr(settings, "SERVICE_VARIANT", None) or "lms").lower()
    return "cms" if variant.startswith("cms") else "lms"
