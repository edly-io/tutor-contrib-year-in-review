from datetime import UTC, datetime, timedelta

import pytest
from django.contrib.auth import get_user_model

from year_in_review import registry, services
from year_in_review.models import UserYearReview
from year_in_review.stats.base import Audience, BaseStat, Service

pytestmark = pytest.mark.django_db

IN_WINDOW = datetime(2026, 12, 14, 12, 0, tzinfo=UTC)
OUTSIDE_WINDOW = datetime(2026, 6, 1, tzinfo=UTC)
CALLS: list[str] = []


class SvcRoot(BaseStat):
    abstract = True


class SvcCount(SvcRoot):
    id = "svc_count"
    order = 1

    def compute(self, ctx):
        CALLS.append(self.id)
        return {"value": ctx.year, "start": ctx.start.isoformat()}


class SvcEmpty(SvcRoot):
    id = "svc_empty"
    order = 2

    def compute(self, ctx):
        CALLS.append(self.id)
        return None


class SvcBroken(SvcRoot):
    id = "svc_broken"
    order = 3

    def compute(self, ctx):
        raise RuntimeError("boom")


class SvcZero(SvcRoot):
    id = "svc_zero"
    order = 6

    def compute(self, ctx):
        CALLS.append(self.id)
        return {"value": 0}


class SvcUnavailable(SvcRoot):
    id = "svc_unavailable"
    order = 7
    required_apps = ("not.installed",)

    def compute(self, ctx):
        raise AssertionError("unavailable stat computed")


class SvcStaffOnly(SvcRoot):
    id = "svc_staff_only"
    order = 4

    def is_enabled(self, user, site=None):
        return user.is_staff

    def compute(self, ctx):
        return {"value": 1}


class SvcAuthor(SvcRoot):
    id = "svc_author"
    order = 5
    audience = Audience.AUTHOR
    service = Service.CMS

    def compute(self, ctx):  # never called in the LMS
        raise AssertionError("CMS stat computed in the LMS")


@pytest.fixture(autouse=True)
def only_these_stats(monkeypatch):
    """The review uses only the Svc* stats of this module."""
    CALLS.clear()
    original = registry.stat_classes
    monkeypatch.setattr(registry, "stat_classes", lambda root=BaseStat: original(SvcRoot))


@pytest.fixture
def remote(monkeypatch):
    calls = []
    monkeypatch.setattr(services, "request_remote_compute", lambda *args: calls.append(args))
    return calls


@pytest.fixture
def user():
    return get_user_model().objects.create(username="learner")


def stored(user, year=2026):
    """{stat_id: data} of every stored row of the user."""
    return {stat_id: entry["data"] for stat_id, entry in services.load_results(user, year).items()}


def store(user, stat_id, data, computed_at, service="lms", year=2026):
    services.save_results(user, year, service, {stat_id: {"data": data, "computed_at": computed_at.isoformat()}})


def set_computed_at(when):
    """Pretend every stored result was computed at `when` (independent of the real clock)."""
    for row in UserYearReview.objects.all():
        row.results = {k: {**v, "computed_at": when.isoformat()} for k, v in row.results.items()}
        row.save()


def ids(review):
    return [card["id"] for card in review["stats"]]


def test_unavailable_when_disabled(settings, user):
    settings.YEAR_IN_REVIEW = {"ENABLED": False}
    assert services.build_review(user, now=IN_WINDOW) == {"enabled": False, "available": False}


def test_unavailable_outside_window(user):
    assert services.build_review(user, now=OUTSIDE_WINDOW) == {"enabled": True, "available": False}


def test_unavailable_with_invalid_window(settings, user):
    settings.YEAR_IN_REVIEW = {"ENABLED": True, "WINDOW_START": "bad"}
    assert services.build_review(user, now=IN_WINDOW) == {"enabled": True, "available": False}


def test_review_computes_lms_stats_and_asks_cms_for_the_rest(user, remote):
    review = services.build_review(user, now=IN_WINDOW)

    assert review["available"] is True
    assert review["enabled"] is True
    assert review["year"] == 2026
    assert review["window"] == {"start": "2026-12-01", "end": "2027-01-31"}
    # empty stat hidden, broken stat skipped, staff-only stat hidden for a learner, CMS stat pending
    assert ids(review) == ["svc_count"]
    assert review["stats"][0]["data"] == {"value": 2026, "start": "2026-01-01T00:00:00+00:00"}
    assert review["pending"] == ["svc_author"]
    assert [args[2:4] for args in remote] == [("cms", ["svc_author"])]

    # one row for the LMS stats; empty results are stored as "nothing to show"; the unavailable stat
    # is not computed or stored
    assert list(UserYearReview.objects.values_list("service", flat=True)) == ["lms"]
    assert stored(user) == {
        "svc_count": {"value": 2026, "start": "2026-01-01T00:00:00+00:00"},
        "svc_empty": None,
        "svc_zero": None,
    }


def test_user_level_is_enabled(user, remote):
    user.is_staff = True
    user.save()
    assert "svc_staff_only" in ids(services.build_review(user, now=IN_WINDOW))


def test_site_disabled_stat_is_left_out(settings, user, remote):
    settings.YEAR_IN_REVIEW = {"ENABLED": True, "DISABLED_STATS": ["svc_count"]}
    review = services.build_review(user, now=IN_WINDOW)
    assert "svc_count" not in ids(review)
    assert "svc_count" not in CALLS


def test_fresh_snapshot_is_reused(user, remote):
    services.build_review(user, now=IN_WINDOW)
    CALLS.clear()
    services.build_review(user, now=IN_WINDOW)
    assert CALLS == []


def test_stale_snapshot_is_recomputed(user, remote):
    services.build_review(user, now=IN_WINDOW)
    set_computed_at(IN_WINDOW - timedelta(days=2))
    CALLS.clear()
    services.build_review(user, now=IN_WINDOW)
    assert CALLS == ["svc_count", "svc_empty", "svc_zero"]


def test_snapshot_computed_after_year_end_is_final(user, remote):
    january = datetime(2027, 1, 20, tzinfo=UTC)
    services.build_review(user, now=january)
    for row in UserYearReview.objects.all():  # > TTL ago, but after the year ended
        row.results = {k: {**v, "computed_at": "2027-01-02T00:00:00+00:00"} for k, v in row.results.items()}
        row.save()
    CALLS.clear()
    services.build_review(user, now=january)
    assert CALLS == []


def test_cms_snapshot_is_shown_once_stored(user, remote):
    store(user, "svc_author", {"value": 7}, IN_WINDOW, service="cms")
    review = services.build_review(user, now=IN_WINDOW)
    assert "svc_author" in ids(review)
    assert review["pending"] == []
    assert remote == []


def test_stale_empty_payload_is_not_shown(user, remote):
    store(user, "svc_author", {"value": 0}, IN_WINDOW, service="cms")
    review = services.build_review(user, now=IN_WINDOW)
    assert "svc_author" not in ids(review)
    assert review["pending"] == []


def test_failed_stat_keeps_earlier_result(user, remote):
    store(user, "svc_broken", {"value": 5}, IN_WINDOW - timedelta(days=3))
    review = services.build_review(user, now=IN_WINDOW)
    assert "svc_broken" in ids(review)


def test_compute_stats_reports_failures(user):
    failed = []
    services.compute_stats(user, 2026, [SvcBroken(), SvcCount()], failed=failed)
    assert failed == ["svc_broken"]


def test_theme_is_sent_with_the_review(settings, user, remote):
    settings.YEAR_IN_REVIEW = {"ENABLED": True, "THEME": {"primary": "#123456", "animations": "reduced"}}
    assert services.build_review(user, now=IN_WINDOW)["theme"] == {"primary": "#123456", "animations": "reduced"}


def test_cms_task_marks_unavailable_requested_stats(settings, user):
    from year_in_review.tasks import compute_user_review

    settings.SERVICE_VARIANT = "cms"
    SvcUnavailable.service = Service.CMS
    try:
        compute_user_review(user_id=user.id, year=2026, stat_ids=["svc_unavailable", "svc_author"])
    except AssertionError:
        pytest.fail("unavailable stat was computed")
    finally:
        SvcUnavailable.service = Service.LMS
    assert stored(user)["svc_unavailable"] is None
    assert UserYearReview.objects.get(user=user).service == "cms"


def test_services_write_separate_rows_and_merge_entries(user):
    store(user, "a", {"value": 1}, IN_WINDOW)
    store(user, "b", {"value": 2}, IN_WINDOW)
    store(user, "c", {"value": 3}, IN_WINDOW, service="cms")
    store(user, "a", {"value": 9}, IN_WINDOW)

    assert UserYearReview.objects.count() == 2
    assert stored(user) == {"a": {"value": 9}, "b": {"value": 2}, "c": {"value": 3}}


def test_bulk_save_inserts_and_replaces_rows(user):
    other = get_user_model().objects.create(username="other")
    entry = {"data": {"value": 1}, "computed_at": IN_WINDOW.isoformat()}
    services.bulk_save_results(2026, "lms", {user.id: {"a": entry}})
    services.bulk_save_results(2026, "lms", {user.id: {"a": entry, "b": entry}, other.id: {"a": entry}})

    assert UserYearReview.objects.count() == 2
    assert set(services.load_results(user, 2026)) == {"a", "b"}


def test_compute_for_users_skips_fresh_and_keeps_other_entries(settings, user):
    config = services.task_config()
    store(user, "svc_count", {"value": 1}, datetime.now(UTC))  # fresh
    store(user, "keep_me", {"value": 5}, datetime.now(UTC))
    counts = services.compute_for_users([user], 2026, [SvcCount(), SvcZero()], config)

    assert counts == {"computed": 1, "skipped": 0}
    assert CALLS == ["svc_zero"]
    assert stored(user) == {"svc_count": {"value": 1}, "keep_me": {"value": 5}, "svc_zero": None}
    assert services.compute_for_users([user], 2026, [SvcCount(), SvcZero()], config) == {"computed": 0, "skipped": 1}
