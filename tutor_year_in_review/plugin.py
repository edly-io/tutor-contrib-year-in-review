"""
Tutor plugin for Year in Review.

It installs the `year_in_review` Django app into the LMS/CMS images, builds the MFE from
this repository's `frontend/` folder into the `mfe` image, serves it at
`{{ MFE_HOST }}/year-in-review/`, and writes the Django settings from Tutor config.
"""

from __future__ import annotations

import os
from glob import glob
from importlib import resources

import click
from tutor import fmt, hooks
from tutor import plugins as tutor_plugins

from year_in_review import __version__

########################################
# CONFIGURATION
########################################

hooks.Filters.CONFIG_DEFAULTS.add_items(
    [
        ("YEAR_IN_REVIEW_VERSION", __version__),
        # Where the image builds get the code from (backend pip install and MFE build).
        ("YEAR_IN_REVIEW_REPOSITORY", "https://github.com/edly-io/tutor-contrib-year-in-review.git"),
        ("YEAR_IN_REVIEW_GIT_REF", "master"),
        # Feature switch; SiteConfiguration "YEAR_IN_REVIEW": {"ENABLED": ...} overrides it per site.
        ("YEAR_IN_REVIEW_ENABLED", False),
        # Display window for year n: WINDOW_START in year n -> WINDOW_END (in n+1 when it falls earlier
        # in the calendar than WINDOW_START). Format MM-DD.
        ("YEAR_IN_REVIEW_WINDOW_START", "12-01"),
        ("YEAR_IN_REVIEW_WINDOW_END", "01-31"),
        # Stat ids disabled platform-wide (a site can disable more through SiteConfiguration).
        ("YEAR_IN_REVIEW_DISABLED_STATS", []),
        # Snapshots of a year that is not over yet are recomputed after this many seconds.
        ("YEAR_IN_REVIEW_SNAPSHOT_TTL", 86400),
        # Celery queue of the CMS workers, for author stats requested from the LMS.
        ("YEAR_IN_REVIEW_CMS_QUEUE", "edx.cms.core.default"),
        # Port of `npm start` in frontend/ during development.
        ("YEAR_IN_REVIEW_MFE_DEV_PORT", 2030),
    ]
)

# `tutor mounts add /path/to/tutor-contrib-year-in-review` -> editable install in the images.
hooks.Filters.MOUNTED_DIRECTORIES.add_items([("openedx", "tutor-contrib-year-in-review")])


@hooks.Actions.CONFIG_LOADED.add()
def _check_mfe_plugin(_config) -> None:
    if not tutor_plugins.is_loaded("mfe"):
        fmt.echo_alert(
            "year-in-review: the 'mfe' plugin is not enabled, so the Year in Review frontend will not be "
            "built or served. Run `tutor plugins enable mfe`."
        )


########################################
# COMMANDS
########################################


@click.command(name="year-in-review-snapshot", help="Compute Year in Review snapshots in the LMS and the CMS")
@click.option("--year", type=int, help="Review year (default: the year whose window is open today)")
@click.option("--users", default="", help="Comma-separated user ids (default: users active during the year)")
@click.option("--sync", is_flag=True, help="Compute in the job container instead of enqueuing Celery tasks")
def snapshot_command(year: int | None, users: str, sync: bool) -> list[tuple[str, str]]:
    args = []
    if year:
        args.append(f"--year {year}")
    if users:
        args.append(f"--users {users}")
    if sync:
        args.append("--sync")
    suffix = " ".join(args)
    return [
        ("lms", f"./manage.py lms year_in_review_snapshot {suffix}"),
        ("cms", f"./manage.py cms year_in_review_snapshot {suffix}"),
    ]


hooks.Filters.CLI_DO_COMMANDS.add_item(snapshot_command)

########################################
# PATCHES
########################################

for path in glob(str(resources.files("tutor_year_in_review") / "patches" / "*")):
    with open(path, encoding="utf-8") as patch_file:
        # LOW priority: our `mfe-dockerfile-production-final` stage should come after other plugins'.
        hooks.Filters.ENV_PATCHES.add_item((os.path.basename(path), patch_file.read()), priority=hooks.priorities.LOW)
