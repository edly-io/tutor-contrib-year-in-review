from types import SimpleNamespace

from year_in_review.conf import DEFAULTS, build_config, get_service, get_site_values


def test_site_overrides_scalars_and_disabled_stats_are_a_union():
    config = build_config(
        {**DEFAULTS, "ENABLED": False, "DISABLED_STATS": ["a"]},
        {"ENABLED": True, "WINDOW_START": "11-15", "DISABLED_STATS": ["b"]},
    )
    assert config.enabled is True
    assert config.window_start == "11-15"
    assert config.window_end == "01-31"
    assert config.disabled_stats == {"a", "b"}
    assert config.is_stat_disabled("a") and config.is_stat_disabled("b")
    assert not config.is_stat_disabled("c")


def test_site_cannot_re_enable_a_stat_disabled_in_settings():
    config = build_config({**DEFAULTS, "DISABLED_STATS": ["a"]}, {"DISABLED_STATS": []})
    assert config.is_stat_disabled("a")


def _site(value):
    return SimpleNamespace(configuration=SimpleNamespace(get_value=lambda name, default=None: value))


def test_site_values_from_given_site():
    assert get_site_values(_site({"ENABLED": True})) == {"ENABLED": True}


def test_site_values_ignore_non_dict():
    assert get_site_values(_site(["not", "a", "dict"])) == {}


def test_site_values_without_configuration():
    assert get_site_values(SimpleNamespace()) == {}


def test_site_values_outside_edx_platform():
    assert get_site_values(None) == {}  # no edx-platform: no site configuration


def test_service(settings):
    settings.SERVICE_VARIANT = "cms"
    assert get_service() == "cms"
    settings.SERVICE_VARIANT = "lms"
    assert get_service() == "lms"
