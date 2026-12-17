"""
Tutor plugin for Year in Review.

It installs the `year_in_review` Django app into the LMS/CMS images, registers the
`frontend-app-year-in-review/` folder of this repository as the `year-in-review` MFE of tutor-mfe
(built into the `mfe` image, served at `{{ MFE_HOST }}/year-in-review/`, with its own dev
container), and writes the Django settings from Tutor config.
"""

from __future__ import annotations

import os
import shlex
from glob import glob
from importlib import resources

import click
from tutor import fmt, hooks
from tutor import plugins as tutor_plugins

try:
    from tutormfe.hooks import MFE_APPS
except ImportError:  # tutor-mfe not installed: the backend still works, without the MFE
    MFE_APPS = None

from year_in_review import __version__

MFE_NAME = "year-in-review"
MFE_FOLDER = "frontend-app-year-in-review"  # `tutor mounts add` of this folder is picked up by tutor-mfe
DEFAULT_REPOSITORY = "https://github.com/edly-io/tutor-contrib-year-in-review.git"
DEFAULT_GIT_REF = "master"
DEFAULT_MFE_DEV_PORT = 2030

########################################
# CONFIGURATION
########################################

hooks.Filters.CONFIG_DEFAULTS.add_items(
    [
        ("YEAR_IN_REVIEW_VERSION", __version__),
        # Where the image builds get the code from (backend pip install and MFE build).
        ("YEAR_IN_REVIEW_REPOSITORY", DEFAULT_REPOSITORY),
        ("YEAR_IN_REVIEW_GIT_REF", DEFAULT_GIT_REF),
        # Feature switch; SiteConfiguration "YEAR_IN_REVIEW": {"ENABLED": ...} overrides it per site.
        ("YEAR_IN_REVIEW_ENABLED", True),
        # Display window for year n: WINDOW_START in year n -> WINDOW_END (in n+1 when it falls earlier
        # in the calendar than WINDOW_START). Format MM-DD.
        ("YEAR_IN_REVIEW_WINDOW_START", "12-01"),
        ("YEAR_IN_REVIEW_WINDOW_END", "01-31"),
        # Stat ids disabled platform-wide (a site can disable more through SiteConfiguration).
        # library_publishes runs in the CMS and needs a CMS Celery worker (none in `tutor dev`).
        ("YEAR_IN_REVIEW_DISABLED_STATS", ["library_publishes"]),
        # Snapshots of a year that is not over yet are recomputed after this many seconds.
        ("YEAR_IN_REVIEW_SNAPSHOT_TTL", 86400),
        # A change to a stat's data (a signal in its `recompute_on`) recomputes the stored review of
        # that user after this many seconds; a burst of changes costs one task.
        ("YEAR_IN_REVIEW_RECOMPUTE_DELAY", 300),
        # Celery queue of the CMS workers, for author stats requested from the LMS.
        ("YEAR_IN_REVIEW_CMS_QUEUE", "edx.cms.core.default"),
        # Whether users may share their review on a public page (SiteConfiguration "SHARING_ENABLED"
        # overrides it per site).
        ("YEAR_IN_REVIEW_SHARING_ENABLED", True),
        # Look of the MFE on top of the brand package; SiteConfiguration "YEAR_IN_REVIEW": {"THEME": ...}
        # overrides it key by key. Keys: primary, accent, background, text (CSS colors), logo_url,
        # hero_image_url, animations ("full" | "reduced" | "off"), music ({"mode": "on" | "random" |
        # "off", "default": "<track id>", "tracks": [https or root-relative URLs, or {"id", "title",
        # "url"}]}). `music.default` is the platform-wide default track (built-in ids: warm-pages,
        # sunny-desk, open-notebook, garden-path, bright-margins, small-wins, tea-break,
        # next-chapter, kind-words, easy-steps, golden-hour); a site's THEME.music replaces it.
        ("YEAR_IN_REVIEW_THEME", {}),
        # Port of the year-in-review MFE dev server (`tutor dev`).
        ("YEAR_IN_REVIEW_MFE_DEV_PORT", DEFAULT_MFE_DEV_PORT),
    ]
)

# `tutor mounts add /path/to/tutor-contrib-year-in-review` -> editable install in the images.
hooks.Filters.MOUNTED_DIRECTORIES.add_items([("openedx", "tutor-contrib-year-in-review")])


########################################
# MFE
########################################

# MFE_APPS entries are plain values (not templates), so the repository, ref and port are copied
# from the Tutor config when it is loaded.
_mfe_source = {"repository": DEFAULT_REPOSITORY, "ref": DEFAULT_GIT_REF, "port": DEFAULT_MFE_DEV_PORT}

if MFE_APPS is not None:

    @MFE_APPS.add()
    def _add_year_in_review_mfe(apps: dict) -> dict:
        apps[MFE_NAME] = {
            "repository": _mfe_source["repository"],
            # `ref:folder`: Docker's git ADD takes only that folder, as tutor-mfe expects an MFE at the root.
            "version": f"{_mfe_source['ref']}:{MFE_FOLDER}",
            "port": _mfe_source["port"],
        }
        return apps


@hooks.Actions.CONFIG_LOADED.add()
def _configure_mfe(config) -> None:
    if not tutor_plugins.is_loaded("mfe"):
        fmt.echo_alert(
            "year-in-review: the 'mfe' plugin is not enabled, so the Year in Review frontend will not be "
            "built or served. Run `tutor plugins enable mfe`."
        )
        return
    _mfe_source.update(
        repository=config["YEAR_IN_REVIEW_REPOSITORY"],
        ref=config["YEAR_IN_REVIEW_GIT_REF"],
        port=config["YEAR_IN_REVIEW_MFE_DEV_PORT"],
    )
    # tutor-mfe caches the MFE list until plugins change; it may have been read before the config.
    # Imported here, not at module level, so that tutor-mfe's plugin module is not loaded by this one.
    from tutormfe.plugin import get_mfes

    get_mfes.cache_clear()


########################################
# COMMANDS
########################################


@click.command(name="compute-year-in-review", help="Compute and store Year in Review stats in the LMS and the CMS")
@click.option("--year", type=int, help="Review year (default: the year whose window is open or last opened)")
@click.option("--users", default="", help="Comma-separated user ids, usernames or emails (default: all active users)")
@click.option("--active-since", default="", help="Only users who logged in since this date (YYYY-MM-DD)")
@click.option("--stats", default="", help="Comma-separated stat ids (default: all)")
@click.option("--force", is_flag=True, help="Recompute results that are still fresh")
@click.option("--sync", is_flag=True, help="Compute in the job containers instead of enqueuing Celery tasks")
def compute_command(
    year: int | None, users: str, active_since: str, stats: str, force: bool, sync: bool
) -> list[tuple[str, str]]:
    args = []
    if year:
        args.append(f"--year {year}")
    for name, value in (("--users", users), ("--active-since", active_since), ("--stats", stats)):
        if value:
            args.append(f"{name} {shlex.quote(value)}")
    if force:
        args.append("--force")
    if sync:
        args.append("--sync")
    suffix = " ".join(args)
    return [
        ("lms", f"./manage.py lms compute_year_in_review {suffix}"),
        ("cms", f"./manage.py cms compute_year_in_review {suffix}"),
    ]


hooks.Filters.CLI_DO_COMMANDS.add_item(compute_command)

########################################
# PATCHES
########################################

for path in glob(str(resources.files("tutor_year_in_review") / "patches" / "*")):
    with open(path, encoding="utf-8") as patch_file:
        # LOW priority: our settings come after tutor-mfe's (MFE_CONFIG, CORS) and the other plugins'.
        hooks.Filters.ENV_PATCHES.add_item((os.path.basename(path), patch_file.read()), priority=hooks.priorities.LOW)
