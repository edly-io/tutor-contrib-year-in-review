"""
Compute Year in Review snapshots for this service's stats (run it in the LMS and in the CMS):

    ./manage.py lms year_in_review_snapshot [--year 2026] [--users 3,4] [--sync]
    ./manage.py cms year_in_review_snapshot [--year 2026] [--users 3,4] [--sync]

or, with Tutor: `tutor local do year-in-review-snapshot`.
"""

from __future__ import annotations

from datetime import UTC, datetime

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from year_in_review.conf import get_service
from year_in_review.registry import get_stats
from year_in_review.services import compute_stats, task_config
from year_in_review.tasks import compute_user_review
from year_in_review.window import WindowConfigError, latest_period


class Command(BaseCommand):
    help = "Compute Year in Review snapshots for the stats that run in this service"

    def add_arguments(self, parser):
        parser.add_argument("--year", type=int, help="Review year (default: the open or latest window's year)")
        parser.add_argument("--users", default="", help="Comma-separated user ids (default: users active that year)")
        parser.add_argument("--sync", action="store_true", help="Compute here instead of enqueuing Celery tasks")
        parser.add_argument("--batch-size", type=int, default=500)

    def handle(self, *args, **options):
        config = task_config()
        service = get_service()
        if options["year"]:
            year = options["year"]
        else:
            try:
                year = latest_period(datetime.now(UTC).date(), config.window_start, config.window_end).year
            except WindowConfigError as exc:
                raise CommandError(str(exc)) from exc

        stats = get_stats(config, service=service)
        if not stats:
            self.stdout.write(f"No enabled stats run in the {service}; nothing to do.")
            return

        users = get_user_model().objects.filter(is_active=True)
        if options["users"]:
            try:
                ids = [int(value) for value in options["users"].split(",") if value.strip()]
            except ValueError as exc:
                raise CommandError("--users must be comma-separated integers") from exc
            users = users.filter(id__in=ids)
        else:
            users = users.filter(last_login__gte=datetime(year, 1, 1, tzinfo=UTC))

        count = 0
        for user in users.order_by("id").iterator(chunk_size=options["batch_size"]):
            if options["sync"]:
                compute_stats(user, year, stats)
            else:
                compute_user_review.delay(user_id=user.id, year=year)
            count += 1
        action = "Computed" if options["sync"] else "Enqueued"
        self.stdout.write(f"{action} {service} stats {[s.id for s in stats]} for {count} users, year {year}.")
