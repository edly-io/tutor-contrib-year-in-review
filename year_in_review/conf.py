"""
Configuration: Django settings `YEAR_IN_REVIEW` (defaults below), overridden per site by the
SiteConfiguration key `YEAR_IN_REVIEW`.

- Scalar keys: the site value wins.
- DISABLED_STATS: a stat disabled in either place is disabled (union).
- THEME: merged key by key (the site's keys win); invalid values are dropped with a warning.
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field

from django.conf import settings

log = logging.getLogger(__name__)

SETTINGS_NAME = "YEAR_IN_REVIEW"
SITE_CONFIGURATION_KEY = "YEAR_IN_REVIEW"

DEFAULTS = {
    "ENABLED": True,
    "WINDOW_START": "12-01",
    "WINDOW_END": "01-31",
    "DISABLED_STATS": [],
    "SNAPSHOT_TTL": 86400,
    # Seconds between a signal of a stat's `recompute_on` and the (debounced) recompute it triggers.
    "RECOMPUTE_DELAY": 300,
    "CMS_QUEUE": "edx.cms.core.default",
    "MFE_URL": "",
    # Look of the MFE, on top of the brand package (Paragon tokens). Sent to the MFE in the review.
    "THEME": {},
}

THEME_COLOR_KEYS = ("primary", "accent", "background", "text")
THEME_URL_KEYS = ("logo_url", "hero_image_url")
THEME_ANIMATIONS = ("full", "reduced", "off")
THEME_MUSIC_MODES = ("random", "first", "off")
_COLOR = re.compile(r"^(#[0-9a-fA-F]{3,8}|(rgb|rgba|hsl|hsla)\([0-9.,%\s/]+\)|[a-zA-Z]{3,20})$")
_URL = re.compile(r"^(https?://[^\s\"'<>()]+|/[^\s\"'<>()]*)$")
# Music tracks: https or root-relative (not protocol-relative "//host") URLs only.
_TRACK_URL = re.compile(r"^(https://[^\s\"'<>()]+|/(?!/)[^\s\"'<>()]*)$")


@dataclass(frozen=True)
class Config:
    enabled: bool
    window_start: str
    window_end: str
    disabled_stats: frozenset[str] = field(default_factory=frozenset)
    snapshot_ttl: int = 86400
    recompute_delay: int = 300
    cms_queue: str = "edx.cms.core.default"
    mfe_url: str = ""
    theme: dict = field(default_factory=dict)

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
        recompute_delay=max(0, int(merged.get("RECOMPUTE_DELAY", DEFAULTS["RECOMPUTE_DELAY"]))),
        cms_queue=str(merged["CMS_QUEUE"]),
        mfe_url=str(merged.get("MFE_URL") or ""),
        theme=clean_theme({**_as_dict(settings_values.get("THEME")), **_as_dict(site_values.get("THEME"))}),
    )


def _as_dict(value) -> dict:
    return value if isinstance(value, dict) else {}


def clean_theme(theme: dict) -> dict:
    """Keep the known THEME keys with safe values (they end up in CSS and <img src>)."""
    cleaned = {}
    for key, value in theme.items():
        if value in (None, ""):
            continue
        if key in THEME_COLOR_KEYS and isinstance(value, str) and _COLOR.match(value.strip()):
            cleaned[key] = value.strip()
        elif key in THEME_URL_KEYS and isinstance(value, str) and _URL.match(value.strip()):
            cleaned[key] = value.strip()
        elif key == "animations" and value in THEME_ANIMATIONS:
            cleaned[key] = value
        elif key == "music" and isinstance(value, dict):
            music = clean_music(value)
            if music:
                cleaned[key] = music
        else:
            log.warning("year_in_review: ignoring invalid THEME %s=%r", key, value)
    return cleaned


def clean_music(music: dict) -> dict:
    """
    THEME "music": {"mode": "random" | "first" | "off", "tracks": [URLs]}. Invalid parts are dropped
    with a warning (the MFE then uses its defaults: mode "random", the built-in tracks).
    """
    cleaned = {}
    for key, value in music.items():
        if key == "mode" and value in THEME_MUSIC_MODES:
            cleaned[key] = value
        elif key == "tracks" and isinstance(value, list | tuple):
            tracks = []
            for track in value:
                if isinstance(track, str) and _TRACK_URL.match(track.strip()):
                    tracks.append(track.strip())
                else:
                    log.warning("year_in_review: ignoring invalid THEME music track %r", track)
            cleaned[key] = tracks
        else:
            log.warning("year_in_review: ignoring invalid THEME music %s=%r", key, value)
    return cleaned


def get_config(site=None) -> Config:
    return build_config(get_settings_values(), get_site_values(site))


def get_service() -> str:
    """'lms' or 'cms': the service this process runs in."""
    variant = (getattr(settings, "SERVICE_VARIANT", None) or "lms").lower()
    return "cms" if variant.startswith("cms") else "lms"
