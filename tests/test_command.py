from datetime import UTC, datetime, timedelta

import pytest
from django.contrib.auth import get_user_model
from django.core.management import CommandError, call_command

from year_in_review import registry
from year_in_review.models import UserYearReview
from year_in_review.stats.base import BaseStat

pytestmark = pytest.mark.django_db
COMPUTED: list[tuple[str, str]] = []


class CmdRoot(BaseStat):
    abstract = True


class CmdOne(CmdRoot):
    id = "cmd_one"

    def compute(self, ctx):
        COMPUTED.append((ctx.user.username, self.id))
        return {"value": 1}


class CmdTwo(CmdRoot):
    id = "cmd_two"

    def compute(self, ctx):
        COMPUTED.append((ctx.user.username, self.id))
        return {"value": 2}


@pytest.fixture(autouse=True)
def only_command_stats(monkeypatch):
    COMPUTED.clear()
    original = registry.stat_classes
    monkeypatch.setattr(registry, "stat_classes", lambda root=BaseStat: original(CmdRoot))


@pytest.fixture
def users():
    model = get_user_model()
    return [
        model.objects.create(username="ann", email="ann@example.com", last_login=datetime(2026, 3, 1, tzinfo=UTC)),
        model.objects.create(username="bob", email="bob@example.com"),  # never logged in
        model.objects.create(username="cid", email="cid@example.com", is_active=False),
    ]


def run(*args):
    call_command("compute_year_in_review", "--year", "2026", "--sync", *args)


def test_all_active_users_by_default(users):
    run()
    assert sorted(COMPUTED) == [("ann", "cmd_one"), ("ann", "cmd_two"), ("bob", "cmd_one"), ("bob", "cmd_two")]
    assert UserYearReview.objects.filter(year=2026).count() == 2  # one row per user (and service)


def test_user_list_by_id_username_or_email(users, capsys):
    run("--users", f"{users[0].id},bob@example.com,nobody")
    assert {name for name, _ in COMPUTED} == {"ann", "bob"}
    assert "nobody" in capsys.readouterr().err


def test_users_file(users, tmp_path):
    path = tmp_path / "users.txt"
    path.write_text("bob\n\n")
    run("--users-file", str(path))
    assert {name for name, _ in COMPUTED} == {"bob"}


def test_active_since(users):
    run("--active-since", "2026-01-01")
    assert {name for name, _ in COMPUTED} == {"ann"}


def test_fresh_results_are_skipped_unless_forced(users):
    run("--users", "ann")
    COMPUTED.clear()
    run("--users", "ann")
    assert COMPUTED == []
    run("--users", "ann", "--force")
    assert len(COMPUTED) == 2


def test_stale_results_are_recomputed(users):
    run("--users", "ann")
    for row in UserYearReview.objects.all():
        old = (datetime.now(UTC) - timedelta(days=3)).isoformat()
        row.results = {k: {**v, "computed_at": old} for k, v in row.results.items()}
        row.save()
    COMPUTED.clear()
    run("--users", "ann")
    assert len(COMPUTED) == 2


def test_only_some_stats(users):
    run("--users", "ann", "--stats", "cmd_two")
    assert COMPUTED == [("ann", "cmd_two")]


def test_failures_make_the_command_fail(users, monkeypatch):
    def broken(self, ctx):
        raise RuntimeError("boom")

    monkeypatch.setattr(CmdTwo, "compute", broken)
    with pytest.raises(CommandError, match="Some stats failed"):
        run("--users", "ann")
    assert COMPUTED == [("ann", "cmd_one")]


def test_enqueues_one_task_per_batch_without_sync(users, monkeypatch):
    from year_in_review.management.commands import compute_year_in_review as command

    calls = []
    monkeypatch.setattr(command.compute_users_review, "apply_async", lambda **kw: calls.append(kw))
    call_command("compute_year_in_review", "--year", "2026", "--batch-size", "1")
    assert [c["kwargs"]["user_ids"] for c in calls] == [[users[0].id], [users[1].id]]
    assert calls[0]["kwargs"]["stat_ids"] == ["cmd_one", "cmd_two"]


def test_batch_task_computes_and_stores(users):
    from year_in_review.tasks import compute_users_review

    compute_users_review(user_ids=[users[0].id, users[2].id], year=2026)  # users[2] is inactive
    assert {name for name, _ in COMPUTED} == {"ann"}
    assert UserYearReview.objects.count() == 1


def test_batches_write_in_bulk(users, django_assert_max_num_queries):
    model = get_user_model()
    for i in range(20):
        model.objects.create(username=f"u{i}")
    with django_assert_max_num_queries(12):  # not one write per user and stat
        run("--batch-size", "50")
    assert UserYearReview.objects.count() == 22
