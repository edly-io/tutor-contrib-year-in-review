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


def ids(review):
    return [card["id"] for card in review["stats"]]


def test_unavailable_when_disabled(settings, user):
    settings.YEAR_IN_REVIEW = {"ENABLED": False}
    assert services.build_review(user, now=IN_WINDOW) == {"available": False}


def test_unavailable_outside_window(user):
    assert services.build_review(user, now=OUTSIDE_WINDOW) == {"available": False}


def test_unavailable_with_invalid_window(settings, user):
    settings.YEAR_IN_REVIEW = {"ENABLED": True, "WINDOW_START": "bad"}
    assert services.build_review(user, now=IN_WINDOW) == {"available": False}


def test_review_computes_lms_stats_and_asks_cms_for_the_rest(user, remote):
    review = services.build_review(user, now=IN_WINDOW)

    assert review["available"] is True
    assert review["year"] == 2026
    assert review["window"] == {"start": "2026-12-01", "end": "2027-01-31"}
    # empty stat hidden, broken stat skipped, staff-only stat hidden for a learner, CMS stat pending
    assert ids(review) == ["svc_count"]
    assert review["stats"][0]["data"] == {"value": 2026, "start": "2026-01-01T00:00:00+00:00"}
    assert review["pending"] == ["svc_author"]
    assert [args[2:4] for args in remote] == [("cms", ["svc_author"])]

    stored = dict(UserYearReview.objects.filter(user=user, year=2026).values_list("stat_id", "payload"))
    assert stored == {"svc_count": {"value": 2026, "start": "2026-01-01T00:00:00+00:00"}, "svc_empty": None}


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
    UserYearReview.objects.update(computed_at=IN_WINDOW - timedelta(days=2))
    CALLS.clear()
    services.build_review(user, now=IN_WINDOW)
    assert CALLS == ["svc_count", "svc_empty"]


def test_snapshot_computed_after_year_end_is_final(user, remote):
    january = datetime(2027, 1, 20, tzinfo=UTC)
    services.build_review(user, now=january)
    UserYearReview.objects.update(computed_at=datetime(2027, 1, 2, tzinfo=UTC))  # > TTL ago, but after year end
    CALLS.clear()
    services.build_review(user, now=january)
    assert CALLS == []


def test_cms_snapshot_is_shown_once_stored(user, remote):
    UserYearReview.objects.create(
        user=user, year=2026, stat_id="svc_author", payload={"value": 7}, computed_at=IN_WINDOW
    )
    review = services.build_review(user, now=IN_WINDOW)
    assert "svc_author" in ids(review)
    assert review["pending"] == []
    assert remote == []
