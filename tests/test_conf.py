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


def test_theme_merges_site_over_settings_and_drops_invalid_values():
    from year_in_review.conf import DEFAULTS, build_config

    config = build_config(
        {**DEFAULTS, "THEME": {"primary": "#0a3055", "accent": "red", "logo_url": "https://cdn.example.com/l.svg"}},
        {
            "THEME": {
                "accent": "rgb(10, 20, 30)",
                "background": "url(javascript:alert(1))",
                "hero_image_url": "javascript:alert(1)",
                "animations": "wild",
                "unknown": "x",
            }
        },
    )
    assert config.theme == {
        "primary": "#0a3055",
        "accent": "rgb(10, 20, 30)",
        "logo_url": "https://cdn.example.com/l.svg",
    }


def test_theme_accepts_relative_urls_and_animation_levels():
    from year_in_review.conf import clean_theme

    assert clean_theme({"logo_url": "/static/logo.png", "animations": "off"}) == {
        "logo_url": "/static/logo.png",
        "animations": "off",
    }


def test_theme_music_keeps_valid_mode_and_tracks():
    from year_in_review.conf import clean_theme

    music = {"mode": "first", "tracks": [" https://cdn.example.com/a.mp3 ", "/static/b.m4a"]}
    assert clean_theme({"music": music}) == {
        "music": {"mode": "first", "tracks": ["https://cdn.example.com/a.mp3", "/static/b.m4a"]}
    }
    assert clean_theme({"music": {"mode": "off"}}) == {"music": {"mode": "off"}}


def test_theme_music_drops_invalid_values(caplog):
    from year_in_review.conf import clean_theme

    music = {
        "mode": "loud",
        "tracks": [
            "http://insecure.example.com/a.mp3",
            "//cdn.example.com/a.mp3",
            "javascript:alert(1)",
            "/static/ok.m4a",
            42,
        ],
        "volume": 1,
    }
    with caplog.at_level("WARNING", logger="year_in_review.conf"):
        assert clean_theme({"music": music}) == {"music": {"tracks": ["/static/ok.m4a"]}}
    assert "THEME music mode='loud'" in caplog.text
    assert "THEME music track 'http://insecure.example.com/a.mp3'" in caplog.text
    assert "THEME music volume=1" in caplog.text
    with caplog.at_level("WARNING", logger="year_in_review.conf"):
        assert clean_theme({"music": "on"}) == {}
        assert clean_theme({"music": {"tracks": "/static/a.m4a"}}) == {}
    assert "THEME music='on'" in caplog.text


def test_theme_music_site_value_replaces_settings_value():
    config = build_config(
        {**DEFAULTS, "THEME": {"music": {"mode": "off"}}},
        {"THEME": {"music": {"tracks": ["/static/site.m4a"]}}},
    )
    assert config.theme == {"music": {"tracks": ["/static/site.m4a"]}}


def test_recompute_delay_default_and_override():
    assert build_config(DEFAULTS, {}).recompute_delay == 300
    assert build_config({**DEFAULTS, "RECOMPUTE_DELAY": "60"}, {}).recompute_delay == 60
    assert build_config({**DEFAULTS, "RECOMPUTE_DELAY": -5}, {}).recompute_delay == 0
