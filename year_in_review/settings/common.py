"""Plugin settings shared by LMS and CMS. Defaults live in year_in_review.conf.DEFAULTS."""

from year_in_review.conf import DEFAULTS, SETTINGS_NAME


def plugin_settings(settings):
    setattr(settings, SETTINGS_NAME, {**DEFAULTS, **(getattr(settings, SETTINGS_NAME, None) or {})})
