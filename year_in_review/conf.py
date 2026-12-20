"""
Configuration: Django settings `YEAR_IN_REVIEW` (defaults below), overridden per site by the
SiteConfiguration key `YEAR_IN_REVIEW`.

- Scalar keys: the site value wins.
- DISABLED_STATS: a stat disabled in either place is disabled (union).
- THEME: merged key by key (the site's keys win); invalid values are dropped with a warning.
  A site's THEME "music" replaces the settings' "music" as a whole.
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from urllib.parse import unquote, urlsplit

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
    # Whether users may share their review on a public page (see README, "Sharing").
    "SHARING_ENABLED": True,
    # Look of the MFE, on top of the brand package (Paragon tokens). Sent to the MFE in the review.
    "THEME": {},
}

THEME_COLOR_KEYS = ("primary", "accent", "background", "text")
THEME_URL_KEYS = ("logo_url", "hero_image_url")
THEME_TEXT_KEYS = ("platform_name",)  # shown as text (logo alt, name when no logo loads)
THEME_TEXT_MAX = 100
THEME_ANIMATIONS = ("full", "reduced", "off")
THEME_MUSIC_MODES = ("on", "random", "off")
# Older values still accepted: "first" (the first configured track, else the built-in one) is "on".
THEME_MUSIC_MODE_ALIASES = {"first": "on"}
# Ids of the tracks built into the MFE (frontend-app-year-in-review/src/music/tracks.js), in order;
# the first one is the default.
BUILT_IN_MUSIC_TRACKS = (
    "warm-pages",
    "sunny-desk",
    "open-notebook",
    "garden-path",
    "bright-margins",
    "small-wins",
    "tea-break",
    "next-chapter",
    "kind-words",
    "easy-steps",
    "golden-hour",
)
_TRACK_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$")
TRACK_TITLE_MAX_LENGTH = 80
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
    sharing_enabled: bool = True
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
        sharing_enabled=bool(merged.get("SHARING_ENABLED", DEFAULTS["SHARING_ENABLED"])),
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
        elif key in THEME_TEXT_KEYS and isinstance(value, str) and value.strip():
            cleaned[key] = value.strip()[:THEME_TEXT_MAX]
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
    THEME "music": {"mode": "on" | "random" | "off", "default": "<track id>", "tracks": [...]}.

    - mode: "on" (play the user's pick, else the default track), "random" (a random track per
      visit unless the user picked one), "off" (no music). "first" is accepted as "on" (and, without
      a "default", makes the first configured track the default, as it used to).
    - default: the id of a built-in track (BUILT_IN_MUSIC_TRACKS) or of a configured one.
    - tracks: extra tracks, each a URL (https or root-relative; id and title from the file name) or
      {"id", "title", "url"}. Returned as {"id", "title", "url"} dicts.

    Invalid parts are dropped with a warning (the MFE then uses its defaults: mode "on", the
    built-in tracks, "warm-pages").
    """
    cleaned = {}
    first_alias = False
    default = None
    for key, value in music.items():
        if key == "mode" and value in THEME_MUSIC_MODES:
            cleaned[key] = value
        elif key == "mode" and value in THEME_MUSIC_MODE_ALIASES:
            cleaned[key] = THEME_MUSIC_MODE_ALIASES[value]
            first_alias = True
        elif key == "tracks" and isinstance(value, list | tuple):
            cleaned[key] = _clean_tracks(value)
        elif key == "default" and isinstance(value, str) and value.strip():
            default = value.strip()
        else:
            log.warning("year_in_review: ignoring invalid THEME music %s=%r", key, value)
    configured = [track["id"] for track in cleaned.get("tracks", [])]
    if default is not None:
        if default in BUILT_IN_MUSIC_TRACKS or default in configured:
            cleaned["default"] = default
        else:
            log.warning("year_in_review: ignoring unknown THEME music default=%r", default)
    elif first_alias and configured:
        cleaned["default"] = configured[0]
    return cleaned


def _clean_tracks(tracks) -> list[dict]:
    """Configured music tracks as {"id", "title", "url"}; invalid ones dropped with a warning."""
    cleaned = []
    taken = set(BUILT_IN_MUSIC_TRACKS)
    for value in tracks:
        track = {"url": value} if isinstance(value, str) else value
        url = track.get("url") if isinstance(track, dict) else None
        if not isinstance(url, str) or not _TRACK_URL.match(url.strip()):
            log.warning("year_in_review: ignoring invalid THEME music track %r", value)
            continue
        url = url.strip()
        name = _track_name(url)
        track_id = track.get("id")
        if track_id is None:
            track_id = _unique_id(_slug(name), taken)
        elif not isinstance(track_id, str) or not _TRACK_ID.match(track_id.strip()) or track_id.strip() in taken:
            log.warning("year_in_review: ignoring THEME music track with an invalid or duplicate id %r", track)
            continue
        track_id = track_id.strip()
        title = track.get("title")
        if not isinstance(title, str) or not title.strip():
            if title is not None:
                log.warning("year_in_review: ignoring invalid THEME music track title %r", title)
            title = _title(name)
        taken.add(track_id)
        cleaned.append({"id": track_id, "title": title.strip()[:TRACK_TITLE_MAX_LENGTH], "url": url})
    return cleaned


def _track_name(url: str) -> str:
    """The file name of a track URL, without its extension: "/static/our-anthem.mp3" -> "our-anthem"."""
    path = unquote(urlsplit(url).path)
    name = path.rstrip("/").rsplit("/", 1)[-1]
    return name.rsplit(".", 1)[0] if "." in name.strip(".") else name


def _slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:60] or "track"


def _unique_id(base: str, taken: set) -> str:
    candidate, number = base, 2
    while candidate in taken:
        candidate, number = f"{base}-{number}", number + 1
    return candidate


def _title(name: str) -> str:
    words = re.sub(r"[-_\s]+", " ", name).strip().split(" ")
    return " ".join(word[:1].upper() + word[1:] for word in words if word) or "Music"


def get_config(site=None) -> Config:
    return build_config(get_settings_values(), get_site_values(site))


def get_service() -> str:
    """'lms' or 'cms': the service this process runs in."""
    variant = (getattr(settings, "SERVICE_VARIANT", None) or "lms").lower()
    return "cms" if variant.startswith("cms") else "lms"
