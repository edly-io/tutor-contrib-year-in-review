"""
Compute Year in Review stats and store them (UserYearReview), for all active users or a list.

Users are processed in batches: one bulk upsert per batch (and, without --sync, one Celery task
per batch).

Each service computes its own stats, so run it in the LMS and in the CMS:

    ./manage.py lms compute_year_in_review [--year 2026] [--users 3,alice,bob@example.com] [--sync]
    ./manage.py cms compute_year_in_review ...

or, with Tutor, both at once: `tutor local do compute-year-in-review ...`.
"""

from __future__ import annotations

from datetime import UTC, date, datetime

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db.models import Q

from year_in_review.conf import get_service
from year_in_review.registry import get_stats
from year_in_review.services import compute_for_users, task_config
from year_in_review.tasks import compute_users_review
from year_in_review.window import WindowConfigError, latest_period

PROGRESS_EVERY = 500


class Command(BaseCommand):
    help = "Compute and store Year in Review stats (this service's stats) for all active users or a list"

    def add_arguments(self, parser):
        parser.add_argument("--year", type=int, help="Review year (default: the open or latest window's year)")
        parser.add_argument(
            "--users", default="", help="Comma-separated user ids, usernames or emails (default: all active users)"
        )
        parser.add_argument("--users-file", help="File with one user id, username or email per line")
        parser.add_argument(
            "--active-since", type=date.fromisoformat, help="Only users who logged in since this date (YYYY-MM-DD)"
        )
        parser.add_argument("--stats", default="", help="Comma-separated stat ids (default: all of this service)")
        parser.add_argument("--force", action="store_true", help="Recompute results that are still fresh")
        parser.add_argument("--sync", action="store_true", help="Compute here instead of enqueuing Celery tasks")
        parser.add_argument("--batch-size", type=int, default=200, help="Users per bulk write / Celery task")

    def handle(self, *args, **options):
        config = task_config()
        service = get_service()
        year = options["year"] or self._default_year(config)

        stat_ids = _split(options["stats"]) or None
        stats = get_stats(config, service=service, ids=stat_ids)
        if stat_ids:
            unknown = set(stat_ids) - {s.id for s in get_stats(config, ids=stat_ids)}
            if unknown:
                self.stderr.write(f"Ignoring unknown, disabled or unavailable stats: {sorted(unknown)}")
        if not stats:
            self.stdout.write(f"No enabled stats run in the {service}; nothing to do.")
            return

        users = self._users(options).order_by("id")
        batch_size = options["batch_size"]
        totals = {"computed": 0, "skipped": 0, "enqueued": 0}
        failed: dict[str, int] = {}
        seen = 0
        for batch in _batches(users, batch_size):
            seen += len(batch)
            if options["sync"]:
                counts = compute_for_users(batch, year, stats, config, force=options["force"], failed=failed)
                totals["computed"] += counts["computed"]
                totals["skipped"] += counts["skipped"]
            else:
                # One task per batch: it computes and bulk-writes the batch in the worker.
                routing = {"queue": config.cms_queue} if service == "cms" else {}  # LMS: default routing
                compute_users_review.apply_async(
                    kwargs={
                        "user_ids": [user.id for user in batch],
                        "year": year,
                        "stat_ids": [s.id for s in stats],
                        "force": options["force"],
                    },
                    **routing,
                )
                totals["enqueued"] += 1
            if seen // PROGRESS_EVERY != (seen - len(batch)) // PROGRESS_EVERY:
                self.stdout.write(f"... {seen} users")

        if options["sync"]:
            summary = f"{totals['computed']} computed, {totals['skipped']} already fresh"
        else:
            summary = f"{totals['enqueued']} batch tasks enqueued (up to {batch_size} users each)"
        self.stdout.write(f"{service}, year {year}, stats {[s.id for s in stats]}: {seen} users, {summary}.")
        if failed:
            self.stderr.write(f"Failed stats (users): {failed}")
            raise CommandError("Some stats failed; see the logs.", returncode=1)

    def _default_year(self, config) -> int:
        try:
            return latest_period(datetime.now(UTC).date(), config.window_start, config.window_end).year
        except WindowConfigError as exc:
            raise CommandError(str(exc)) from exc

    def _users(self, options):
        users = get_user_model().objects.filter(is_active=True)
        if options["active_since"]:
            since = datetime.combine(options["active_since"], datetime.min.time(), tzinfo=UTC)
            users = users.filter(last_login__gte=since)

        identifiers = _split(options["users"])
        if options["users_file"]:
            try:
                with open(options["users_file"], encoding="utf-8") as users_file:
                    identifiers += [line.strip() for line in users_file if line.strip()]
            except OSError as exc:
                raise CommandError(f"Cannot read --users-file: {exc}") from exc
        if not identifiers:
            return users

        ids = {int(value) for value in identifiers if value.isdigit()}
        names = {value for value in identifiers if not value.isdigit()}
        query = Q(id__in=ids) | Q(username__in=names) | Q(email__in=names)
        users = users.filter(query)

        found = set()
        for user_id, username, email in users.values_list("id", "username", "email"):
            found.update({str(user_id), username, email})
        missing = [value for value in identifiers if value not in found]
        if missing:
            self.stderr.write(f"Not found or not active, skipped: {missing}")
        return users


def _batches(queryset, size: int):
    """Lists of up to `size` objects, by primary key ranges (no large OFFSETs)."""
    last_id = 0
    while True:
        batch = list(queryset.filter(id__gt=last_id)[:size])
        if not batch:
            return
        yield batch
        last_id = batch[-1].id


def _split(value: str) -> list[str]:
    return [part.strip() for part in (value or "").split(",") if part.strip()]
