"""Signal-driven, debounced recompute (year_in_review.recompute) and BaseStat.users_from_signal."""

from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db.models.signals import post_save
from django.dispatch import Signal
from django.utils import timezone

from year_in_review import recompute, registry, services, tasks
from year_in_review.models import UserYearReview
from year_in_review.stats.base import BaseStat, Service

pytestmark = pytest.mark.django_db

# Signals the test stats listen to (dotted paths: tests.test_recompute.SOMETHING_CHANGED).
SOMETHING_CHANGED = Signal()
OTHER_CHANGED = Signal()
NOT_A_SIGNAL = object()
COMPUTED: list[str] = []


class RecRoot(BaseStat):
    abstract = True


class RecA(RecRoot):
    id = "rec_a"
    recompute_on = ("tests.test_recompute.SOMETHING_CHANGED",)

    def compute(self, ctx):
        COMPUTED.append(self.id)
        return {"value": 1}


class RecB(RecRoot):
    id = "rec_b"
    recompute_on = ("tests.test_recompute.SOMETHING_CHANGED", ("django.db.models.signals.post_save", "auth.User"))

    @classmethod
    def users_from_signal(cls, signal, sender, **kwargs):
        if "instance" in kwargs:  # a User was saved: that user
            return {kwargs["instance"].pk}
        return {kwargs["speaker"], kwargs["listener"]} if "speaker" in kwargs else set()

    def compute(self, ctx):
        COMPUTED.append(self.id)
        return {"value": 2}


class RecBroken(RecRoot):
    id = "rec_broken"
    recompute_on = (
        "tests.test_recompute.OTHER_CHANGED",
        "tests.test_recompute.NOT_A_SIGNAL",  # not a signal: skipped
        "tests.test_recompute.MISSING",  # cannot be imported: skipped
        "django.db.models.signals.post_save",  # a model signal without sender: skipped
        ("tests.test_recompute.OTHER_CHANGED", "nope.Missing"),  # unknown model: skipped
    )

    @classmethod
    def users_from_signal(cls, signal, sender, **kwargs):
        raise RuntimeError("boom")

    def compute(self, ctx):
        return {"value": 3}


class RecCms(RecRoot):
    id = "rec_cms"
    service = Service.CMS
    recompute_on = ("tests.test_recompute.SOMETHING_CHANGED",)  # runs in the CMS: not connected in the LMS

    def compute(self, ctx):
        return {"value": 4}


class RecUnavailable(RecRoot):
    id = "rec_unavailable"
    required_apps = ("not.installed",)
    recompute_on = ("tests.test_recompute.OTHER_CHANGED",)

    def compute(self, ctx):
        raise AssertionError("unavailable stat computed")


@pytest.fixture(autouse=True)
def only_these_stats(monkeypatch):
    COMPUTED.clear()
    cache.clear()
    original = registry.stat_classes
    monkeypatch.setattr(registry, "stat_classes", lambda root=BaseStat: original(RecRoot))
    yield
    cache.clear()


@pytest.fixture
def connected():
    names = recompute.connect_signals()
    yield names
    for name in names:
        for signal in (SOMETHING_CHANGED, OTHER_CHANGED, post_save):
            signal.disconnect(dispatch_uid=f"year_in_review:{name}", sender=None)
            signal.disconnect(dispatch_uid=f"year_in_review:{name}", sender=get_user_model())


@pytest.fixture
def enqueued(monkeypatch):
    calls = []
    monkeypatch.setattr(tasks.compute_user_review, "apply_async", lambda **kwargs: calls.append(kwargs))
    return calls


@pytest.fixture
def user():
    return get_user_model().objects.create(username="speaker")


@pytest.fixture
def other():
    return get_user_model().objects.create(username="listener")


def year():
    return timezone.now().year


def open_review(user, service="lms"):
    """The user has opened their review: a stored row exists."""
    services.save_results(user, year(), service, {})


# ------------------------------------------------------------------------------ users_from_signal


@pytest.mark.parametrize(
    "kwargs, expected",
    [
        ({"user": SimpleNamespace(id=4)}, {4}),
        ({"user": 4}, {4}),
        ({"user_id": 5}, {5}),
        ({"user_id": "6"}, {6}),
        ({"instance": SimpleNamespace(user_id=7), "created": True}, {7}),
        # openedx-events data: CertificateData.user (UserData), PersistentCourseGradeData.user_id
        ({"certificate": SimpleNamespace(user=SimpleNamespace(id=8, pii=None)), "metadata": object()}, {8}),
        ({"grade": SimpleNamespace(user_id=9, user=None)}, {9}),
        ({"instance": SimpleNamespace(user_id=7), "raw": True}, set()),
        ({"instance": SimpleNamespace(name="no user")}, set()),
        ({"user": True, "course_id": "course-v1:A+B+C", "count": 3}, set()),
        ({}, set()),
    ],
)
def test_default_users_from_signal(kwargs, expected):
    assert BaseStat.users_from_signal(SOMETHING_CHANGED, None, **kwargs) == expected


def test_users_from_signal_reads_user_id_before_a_related_user():
    class Row:
        user_id = 11

        @property
        def user(self):
            raise AssertionError("the related user would be a query")

    assert BaseStat.users_from_signal(SOMETHING_CHANGED, None, enrollment=Row()) == {11}


# --------------------------------------------------------------------------------- connection


def test_connects_each_signal_and_sender_once_for_enabled_available_stats_of_this_service(connected):
    assert sorted(connected) == [
        "django.db.models.signals.post_save:auth.User",
        "tests.test_recompute.OTHER_CHANGED",
        "tests.test_recompute.SOMETHING_CHANGED",
    ]
    # Connecting again (e.g. a second ready()) does not add receivers.
    receivers = len(SOMETHING_CHANGED.receivers)
    recompute.connect_signals()
    assert len(SOMETHING_CHANGED.receivers) == receivers


def test_disabled_stats_are_not_connected(settings):
    settings.YEAR_IN_REVIEW = {"DISABLED_STATS": ["rec_a", "rec_b", "rec_broken"]}
    assert recompute.connect_signals() == []


def test_bad_specs_are_logged_and_skipped(caplog, connected):
    text = "\n".join(r.getMessage() + str(r.exc_info and r.exc_info[1]) for r in caplog.get_records("setup"))
    assert text.count("stat rec_broken") == 4
    assert "model signals need a sender" in text


# ------------------------------------------------------------------------------------ handler


def test_no_stored_review_no_task(connected, enqueued, user):
    SOMETHING_CHANGED.send(sender=None, user=user)
    assert enqueued == []
    assert cache.get(recompute.recompute_key("lms", user.id, year())) is None


def test_stored_review_one_debounced_task_for_a_burst(settings, connected, enqueued, user, other):
    settings.YEAR_IN_REVIEW = {"RECOMPUTE_DELAY": 120}
    open_review(user)
    for _ in range(5):
        SOMETHING_CHANGED.send(sender=None, user=user)
    assert enqueued == [
        {
            "kwargs": {"user_id": user.id, "year": year(), "stat_ids": ["rec_a"], "force": True, "debounced": True},
            "countdown": 120,
        }
    ]
    # rec_b's override names both people; only the one with a stored review is recomputed, and its
    # stat joins the queued task instead of enqueuing another.
    SOMETHING_CHANGED.send(sender=None, speaker=user.id, listener=other.id)
    assert len(enqueued) == 1
    assert cache.get(recompute.recompute_key("lms", user.id, year())) == ["rec_a", "rec_b"]


def test_row_of_another_year_or_service_does_not_count(connected, enqueued, user):
    services.save_results(user, year() - 1, "lms", {})
    open_review(user, service="cms")
    SOMETHING_CHANGED.send(sender=None, user=user)
    assert enqueued == []


def test_model_signal_with_sender(connected, enqueued, user):
    open_review(user)
    user.first_name = "Ada"
    user.save()
    assert [call["kwargs"]["stat_ids"] for call in enqueued] == [["rec_b"]]


def test_errors_never_reach_the_sender(connected, enqueued, monkeypatch, user, caplog):
    open_review(user)
    OTHER_CHANGED.send(sender=None, user=user)  # users_from_signal raises
    assert enqueued == []
    assert "users_from_signal() of stat rec_broken failed" in caplog.text

    def fail(**kwargs):
        raise ConnectionError("broker down")

    monkeypatch.setattr(tasks.compute_user_review, "apply_async", fail)
    SOMETHING_CHANGED.send(sender=None, user=user)  # does not raise
    assert "recompute after signal" in caplog.text
    # The failed enqueue does not leave a debounce key behind: the next change tries again.
    assert cache.get(recompute.recompute_key("lms", user.id, year())) is None


def test_disabled_feature_schedules_nothing(settings, enqueued, user):
    settings.YEAR_IN_REVIEW = {"ENABLED": False}
    open_review(user)
    assert recompute.schedule_recompute(user.id, year(), "lms", ["rec_a"]) is False
    assert enqueued == []


# --------------------------------------------------------------------------------------- task


def test_task_keeps_fresh_results_unless_forced(user):
    tasks.compute_user_review(user_id=user.id, year=2026, stat_ids=["rec_a"])
    assert COMPUTED == ["rec_a"]
    tasks.compute_user_review(user_id=user.id, year=2026, stat_ids=["rec_a"])
    assert COMPUTED == ["rec_a"]  # fresh: kept
    tasks.compute_user_review(user_id=user.id, year=2026, stat_ids=["rec_a"], force=True)
    assert COMPUTED == ["rec_a", "rec_a"]


def test_debounced_task_adds_queued_ids_and_ends_the_window(user, enqueued):
    open_review(user)
    recompute.schedule_recompute(user.id, year(), "lms", ["rec_a"])
    recompute.schedule_recompute(user.id, year(), "lms", ["rec_b"])
    tasks.compute_user_review(**enqueued[0]["kwargs"])
    assert sorted(COMPUTED) == ["rec_a", "rec_b"]
    stored = UserYearReview.objects.get(user=user, year=year(), service="lms").results
    assert {k: v["data"] for k, v in stored.items()} == {"rec_a": {"value": 1}, "rec_b": {"value": 2}}
    # The next change starts a new window.
    assert recompute.schedule_recompute(user.id, year(), "lms", ["rec_a"]) is True
    assert len(enqueued) == 2


def test_task_for_a_deleted_user_still_clears_its_key():
    cache.set(recompute.recompute_key("lms", 999, 2026), ["rec_a"])
    tasks.compute_user_review(user_id=999, year=2026, stat_ids=["rec_a"], force=True, debounced=True)
    assert cache.get(recompute.recompute_key("lms", 999, 2026)) is None


def test_year_is_taken_from_now(monkeypatch, connected, enqueued, user):
    monkeypatch.setattr(timezone, "now", lambda: datetime(2025, 12, 31, 23, 0, tzinfo=UTC))
    services.save_results(user, 2025, "lms", {})
    SOMETHING_CHANGED.send(sender=None, user=user)
    assert enqueued[0]["kwargs"]["year"] == 2025


def test_built_in_learner_stats_name_signals_with_senders_for_model_signals():
    from year_in_review.stats import learner

    specs = {
        cls.id: cls.recompute_on
        for cls in vars(learner).values()
        if isinstance(cls, type) and issubclass(cls, BaseStat) and not cls.is_abstract()
    }
    assert all(specs.values()), specs
    for items in specs.values():
        for spec in items:
            signal, sender = recompute.parse_spec(spec)
            assert isinstance(signal, str)
            if signal.startswith("django.db.models.signals."):
                assert sender == "completion.BlockCompletion"
            else:
                assert signal.startswith("openedx_events.learning.signals.")
