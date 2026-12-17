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


def test_sharing_is_on_by_default_and_a_site_can_turn_it_off():
    assert build_config(DEFAULTS, {}).sharing_enabled is True
    assert build_config(DEFAULTS, {"SHARING_ENABLED": False}).sharing_enabled is False
    assert build_config({**DEFAULTS, "SHARING_ENABLED": False}, {"SHARING_ENABLED": True}).sharing_enabled is True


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


def test_theme_music_keeps_valid_modes():
    from year_in_review.conf import clean_theme

    for mode in ("on", "random", "off"):
        assert clean_theme({"music": {"mode": mode}}) == {"music": {"mode": mode}}


def test_theme_music_tracks_as_urls_or_objects():
    from year_in_review.conf import clean_music

    music = {
        "mode": "on",
        "tracks": [
            " https://cdn.example.com/music/Our%20Anthem.mp3?v=2 ",
            "/static/b_side-track.m4a",
            {"id": "club-song", "title": " Club song ", "url": "/static/club.ogg"},
            {"url": "/static/warm-pages.m4a"},  # same name as a built-in track: another id
        ],
    }
    assert clean_music(music) == {
        "mode": "on",
        "tracks": [
            {"id": "our-anthem", "title": "Our Anthem", "url": "https://cdn.example.com/music/Our%20Anthem.mp3?v=2"},
            {"id": "b-side-track", "title": "B Side Track", "url": "/static/b_side-track.m4a"},
            {"id": "club-song", "title": "Club song", "url": "/static/club.ogg"},
            {"id": "warm-pages-2", "title": "Warm Pages", "url": "/static/warm-pages.m4a"},
        ],
    }


def test_theme_music_first_is_an_alias_of_on():
    from year_in_review.conf import clean_music

    # As before: the first configured track plays.
    assert clean_music({"mode": "first", "tracks": ["/static/mine.mp3", "/static/other.mp3"]}) == {
        "mode": "on",
        "tracks": [
            {"id": "mine", "title": "Mine", "url": "/static/mine.mp3"},
            {"id": "other", "title": "Other", "url": "/static/other.mp3"},
        ],
        "default": "mine",
    }
    assert clean_music({"mode": "first"}) == {"mode": "on"}
    assert clean_music({"mode": "first", "default": "tea-break", "tracks": ["/static/mine.mp3"]})["default"] == (
        "tea-break"
    )


def test_theme_music_default_built_in_or_configured(caplog):
    from year_in_review.conf import clean_music

    assert clean_music({"default": "garden-path"}) == {"default": "garden-path"}
    assert clean_music({"default": " mine ", "tracks": ["/static/mine.mp3"]})["default"] == "mine"
    assert clean_music({"default": "club", "tracks": [{"id": "club", "url": "/static/c.mp3"}]})["default"] == "club"
    with caplog.at_level("WARNING", logger="year_in_review.conf"):
        assert clean_music({"default": "no-such-track"}) == {}
        assert clean_music({"default": 3}) == {}
    assert "unknown THEME music default='no-such-track'" in caplog.text
    assert "THEME music default=3" in caplog.text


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
            {"title": "No URL"},
            {"id": "warm-pages", "url": "/static/dup.mp3"},  # a built-in id
            {"id": "bad id!", "url": "/static/x.mp3"},
            {"id": "ok2", "url": "/static/ok2.mp3", "title": 7},
            {"id": "ok", "url": "/static/ok3.mp3"},  # duplicate id
        ],
        "volume": 1,
    }
    with caplog.at_level("WARNING", logger="year_in_review.conf"):
        assert clean_theme({"music": music}) == {
            "music": {
                "tracks": [
                    {"id": "ok", "title": "Ok", "url": "/static/ok.m4a"},
                    {"id": "ok2", "title": "Ok2", "url": "/static/ok2.mp3"},
                ]
            }
        }
    assert "THEME music mode='loud'" in caplog.text
    assert "THEME music track 'http://insecure.example.com/a.mp3'" in caplog.text
    assert "invalid or duplicate id" in caplog.text
    assert "THEME music track title 7" in caplog.text
    assert "THEME music volume=1" in caplog.text
    with caplog.at_level("WARNING", logger="year_in_review.conf"):
        assert clean_theme({"music": "on"}) == {}
        assert clean_theme({"music": {"tracks": "/static/a.m4a"}}) == {}
    assert "THEME music='on'" in caplog.text


def test_theme_music_site_value_replaces_settings_value():
    config = build_config(
        {**DEFAULTS, "THEME": {"music": {"mode": "random", "tracks": ["/static/platform.m4a"]}}},
        {"THEME": {"music": {"default": "garden-path"}}},
    )
    assert config.theme == {"music": {"default": "garden-path"}}
    # A site without its own "music" keeps the settings' value.
    config = build_config({**DEFAULTS, "THEME": {"music": {"default": "tea-break"}}}, {"THEME": {"primary": "red"}})
    assert config.theme == {"music": {"default": "tea-break"}, "primary": "red"}


def test_recompute_delay_default_and_override():
    assert build_config(DEFAULTS, {}).recompute_delay == 300
    assert build_config({**DEFAULTS, "RECOMPUTE_DELAY": "60"}, {}).recompute_delay == 60
    assert build_config({**DEFAULTS, "RECOMPUTE_DELAY": -5}, {}).recompute_delay == 0
