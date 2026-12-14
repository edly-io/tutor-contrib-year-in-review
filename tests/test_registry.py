import pytest
from django.core.exceptions import ImproperlyConfigured

from year_in_review import registry
from year_in_review.conf import DEFAULTS, build_config
from year_in_review.stats.base import BaseStat, CountStat, Service


class Root(BaseStat):
    """Isolates the classes of this test module from the real stats."""

    abstract = True


class Alpha(Root):
    id = "alpha"
    order = 2

    def compute(self, ctx):
        return {"value": 1}


class Intermediate(Root):
    abstract = True  # helper base: not a stat


class Beta(Intermediate):
    id = "beta"
    order = 1
    service = Service.CMS

    def compute(self, ctx):
        return {"value": 2}


class StillAbstract(Root):
    """Does not implement compute(): abstract through abc."""


def test_concrete_subclasses_are_stats_sorted_by_order():
    assert registry.stat_classes(Root) == [Beta, Alpha]


def test_abstract_flag_is_not_inherited():
    assert Intermediate.is_abstract()
    assert not Beta.is_abstract()
    assert StillAbstract.is_abstract()
    assert CountStat.is_abstract()


def test_missing_id_raises():
    class NoIdRoot(BaseStat):
        abstract = True

    class NoId(NoIdRoot):
        def compute(self, ctx):
            return None

    with pytest.raises(ImproperlyConfigured, match="must set `id`"):
        registry.stat_classes(NoIdRoot)


def test_duplicate_id_raises():
    class DupRoot(BaseStat):
        abstract = True

    class One(DupRoot):
        id = "same"

        def compute(self, ctx):
            return None

    class Two(DupRoot):
        id = "same"

        def compute(self, ctx):
            return None

    with pytest.raises(ImproperlyConfigured, match="Duplicate"):
        registry.stat_classes(DupRoot)


@pytest.fixture
def only_test_stats(monkeypatch):
    monkeypatch.setattr(registry, "stat_classes", lambda root=BaseStat: [Beta, Alpha])


def test_get_stats_filters(only_test_stats):
    config = build_config(DEFAULTS, {})
    assert [s.id for s in registry.get_stats(config)] == ["beta", "alpha"]
    assert [s.id for s in registry.get_stats(config, service="lms")] == ["alpha"]
    assert [s.id for s in registry.get_stats(config, ids=["beta"])] == ["beta"]


def test_get_stats_skips_disabled_from_settings_or_site(only_test_stats):
    assert [s.id for s in registry.get_stats(build_config({**DEFAULTS, "DISABLED_STATS": ["alpha"]}, {}))] == ["beta"]
    assert [s.id for s in registry.get_stats(build_config(DEFAULTS, {"DISABLED_STATS": ["beta"]}))] == ["alpha"]


def test_builtin_stats_are_discovered():
    registry.autodiscover()
    ids = {cls.id for cls in registry.stat_classes()}
    assert {
        "courses_enrolled",
        "units_completed",
        "courses_passed",
        "certificates_earned",
        "active_days",
        "longest_streak",
        "activity_by_month",
        "activity_heatmap",
        "course_team_roles",
        "library_publishes",
    } <= ids
