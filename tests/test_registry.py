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


# --- overriding -------------------------------------------------------------------------------


def _stat(base, name, **attrs):
    return type(name, (base,), {"compute": lambda self, ctx: {"value": 1}, **attrs})


def test_subclass_with_same_id_replaces_parent():
    class OvRoot(BaseStat):
        abstract = True

    builtin = _stat(OvRoot, "Builtin", id="units", order=5)
    custom = _stat(builtin, "Custom")  # keeps id "units" and order
    other = _stat(OvRoot, "Other", id="other", order=9)

    assert registry.stat_classes(OvRoot) == [custom, other]


def test_override_of_an_override_wins():
    class OvRoot2(BaseStat):
        abstract = True

    builtin = _stat(OvRoot2, "Builtin", id="units")
    first = _stat(builtin, "First")
    second = _stat(first, "Second")

    assert registry.stat_classes(OvRoot2) == [second]


def test_subclass_with_new_id_is_a_new_stat():
    class OvRoot3(BaseStat):
        abstract = True

    builtin = _stat(OvRoot3, "Builtin", id="units", order=1)
    renamed = _stat(builtin, "Renamed", id="units_v2", order=2)

    assert registry.stat_classes(OvRoot3) == [builtin, renamed]


def test_two_overrides_of_one_stat_raise():
    class OvRoot4(BaseStat):
        abstract = True

    builtin = _stat(OvRoot4, "Builtin", id="units")
    _stat(builtin, "PluginA")
    _stat(builtin, "PluginB")

    with pytest.raises(ImproperlyConfigured, match="Duplicate.*PluginA.*PluginB"):
        registry.stat_classes(OvRoot4)


# --- availability -----------------------------------------------------------------------------


def test_required_apps_decide_availability():
    assert _stat(Root, "NeedsAuth", id="x1", required_apps=("django.contrib.auth",)).is_available()
    assert not _stat(Root, "NeedsMissing", id="x2", required_apps=("lms.djangoapps.certificates",)).is_available()


def test_unavailable_stats_of_this_service_are_left_out(monkeypatch):
    class AvRoot(BaseStat):
        abstract = True

    here = _stat(AvRoot, "Here", id="here", order=1)
    _stat(AvRoot, "Missing", id="missing", order=2, required_apps=("not.installed",))
    remote = _stat(AvRoot, "RemoteMissing", id="remote", order=3, service=Service.CMS, required_apps=("not.installed",))
    original = registry.stat_classes
    monkeypatch.setattr(registry, "stat_classes", lambda root=BaseStat: original(AvRoot))

    # A CMS stat cannot be checked from the LMS: it is kept, and the CMS task decides.
    assert [type(s) for s in registry.get_stats(build_config(DEFAULTS, {}))] == [here, remote]
    assert registry.unavailable_ids("lms") == ["missing"]
    assert registry.unavailable_ids("cms", ["remote"]) == ["remote"]


def test_failing_availability_check_hides_the_stat(monkeypatch):
    class AvRoot2(BaseStat):
        abstract = True

    def broken(cls):
        raise RuntimeError("boom")

    _stat(AvRoot2, "Broken", id="broken", is_available=classmethod(broken))
    original = registry.stat_classes
    monkeypatch.setattr(registry, "stat_classes", lambda root=BaseStat: original(AvRoot2))

    assert registry.get_stats(build_config(DEFAULTS, {})) == []


def test_builtin_stats_declare_required_apps():
    registry.autodiscover()
    builtins = [cls for cls in registry.stat_classes() if cls.__module__.startswith("year_in_review.stats.")]
    assert builtins and all(cls.required_apps for cls in builtins)
