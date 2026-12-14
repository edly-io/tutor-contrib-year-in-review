# Year in Review for Open edX

A yearly recap of each user's activity: courses joined, learning streaks, certificates, a learning
calendar and, for course authors, course teams joined and library publishes. Extensible with new
stats and a customizable UI.

One repository, installed with Tutor:

| Folder | What | Where it runs |
|---|---|---|
| `year_in_review/` | Django app (`lms.djangoapp` + `cms.djangoapp`): stats, snapshots, REST API | LMS and CMS images |
| `frontend/` | Micro-frontend served at `https://{MFE_HOST}/year-in-review/` | `mfe` image |
| `tutor_year_in_review/` | Tutor plugin that installs, builds and configures the two above | the host, next to `tutor` |

## Install

```bash
pip install "tutor-contrib-year-in-review[tutor] @ git+https://github.com/edly-io/tutor-contrib-year-in-review.git"
tutor plugins enable mfe year_in_review
tutor config save --set YEAR_IN_REVIEW_ENABLED=true
tutor images build openedx mfe
tutor local launch
```

`[tutor]` pulls in Tutor; the LMS/CMS images install the package without it.

## When the review is shown

For year *n*, the review is shown from `WINDOW_START` of year *n* to `WINDOW_END` (inclusive), which
is in year *n+1* when it comes earlier in the calendar than `WINDOW_START`. It always covers the
calendar year *n* in the user's time zone (account preference, else `TIME_ZONE`).

Default `12-01` → `01-31`: from 1 Dec 2026 to 31 Jan 2027, users see their 2026.

## Configuration

Tutor config (written into the LMS and CMS Django settings as `YEAR_IN_REVIEW`):

| Tutor setting | Default | |
|---|---|---|
| `YEAR_IN_REVIEW_ENABLED` | `false` | feature switch |
| `YEAR_IN_REVIEW_WINDOW_START` | `"12-01"` | `MM-DD` |
| `YEAR_IN_REVIEW_WINDOW_END` | `"01-31"` | `MM-DD`, inclusive |
| `YEAR_IN_REVIEW_DISABLED_STATS` | `[]` | stat ids hidden everywhere |
| `YEAR_IN_REVIEW_SNAPSHOT_TTL` | `86400` | seconds before a stored result of an unfinished year is recomputed |
| `YEAR_IN_REVIEW_CMS_QUEUE` | `"edx.cms.core.default"` | Celery queue of the CMS workers |
| `YEAR_IN_REVIEW_REPOSITORY`, `YEAR_IN_REVIEW_GIT_REF` | this repo, `master` | source used by the image builds |
| `YEAR_IN_REVIEW_MFE_DEV_PORT` | `2030` | `npm start` port in development |

Per site, add to the site's **SiteConfiguration** (Django admin):

```json
{"YEAR_IN_REVIEW": {"ENABLED": true, "WINDOW_START": "12-15", "DISABLED_STATS": ["activity_heatmap"]}}
```

A site value replaces the setting, except `DISABLED_STATS`: a stat disabled in the settings *or* in
the site is hidden.

## Stats

Every concrete subclass of `BaseStat` is a stat: it appears in every review unless its id is in
`DISABLED_STATS`, and for each user unless its `is_enabled(user, site)` returns `False` (default
`True`). The built-in stats use standard Open edX data and are available to all users:

| id | Audience | Runs in | Data |
|---|---|---|---|
| `courses_enrolled` | learner | LMS | enrollments created in the year |
| `units_completed` | learner | LMS | blocks completed |
| `courses_passed` | learner | LMS | course grades passed |
| `certificates_earned` | learner | LMS | certificates issued |
| `active_days` | learner | LMS | days with a completion |
| `longest_streak` | learner | LMS | longest run of active days |
| `activity_by_month` | learner | LMS | completions per month |
| `activity_heatmap` | learner | LMS | completions per day |
| `course_team_roles` | author | LMS | course team roles granted |
| `library_publishes` | author | CMS | content library (v2) publishes |

A stat with nothing to show (e.g. no authoring activity) returns `None` and gets no card.

### Adding a stat

Put a subclass of `BaseStat` in a module the plugin imports:

- `year_in_review_stats.py` in any installed Django app (discovered like `admin.py`), or
- any module, declared in your package's entry points:
  ```toml
  [project.entry-points."year_in_review.stats"]
  my_stats = "my_package.my_stats"
  ```

```python
from django.utils.translation import gettext_lazy as _
from year_in_review.stats import Audience, BaseStat, Service, StatType


class ForumPosts(BaseStat):
    id = "forum_posts"  # unique; used in DISABLED_STATS and by the frontend
    title = _("Forum posts")
    type = StatType.NUMBER  # how the frontend renders `data`
    audience = Audience.LEARNER
    service = Service.LMS  # Service.CMS for data only the CMS can read
    order = 300

    def is_enabled(self, user, site=None):
        return True  # e.g. hide for some users or sites

    def compute(self, ctx):  # ctx.user, ctx.year, ctx.start, ctx.end (user's tz), ctx.tz
        count = Post.objects.filter(author=ctx.user, created__gte=ctx.start, created__lt=ctx.end).count()
        return {"value": count} if count else None
```

Rules:
- `compute()` must not depend on the site: results are stored per user/year/stat and shared by all
  sites. Use `is_enabled()` for per-site or per-user visibility.
- Import edx-platform (and CMS-only) modules inside `compute()`, not at module level.
- Intermediate base classes set `abstract = True` in their own class body. `CountStat` is a ready
  base for "count this queryset" stats.

`data` shapes per `type`: `number` `{"value", "unit"?}`, `list` `{"value", "items": [{"label"}]}`,
`bars` `{"labels", "values", "highlight_index"?}`, `heatmap` `{"days": {"YYYY-MM-DD": n}}`,
`highlight` `{"label", "value"}`.

## How results are computed

- `GET /api/year-in-review/v1/me/` (LMS) returns the current user's review.
- Results are stored in `UserYearReview` (one row per user, year and stat). The LMS computes its
  stats on request when missing or older than `SNAPSHOT_TTL`; results computed after the year ended
  are final.
- Stats with `service = "cms"` are computed by a Celery task on the CMS queue; until then they are
  listed in `pending` and the frontend polls.
- To compute everyone in advance (recommended when the window opens):
  `tutor local do year-in-review-snapshot [--year 2026] [--users 1,2] [--sync]`
  It runs `year_in_review_snapshot` in the LMS and in the CMS.

## Customizing the UI

- **Theme**: the MFE uses Paragon design tokens and your brand package, like the other MFEs.
- **Plugin slots** (`frontend-plugin-framework`), configured with tutor-mfe's `PLUGIN_SLOTS`
  filter for the MFE name `year-in-review`:

  | Slot id | Wraps |
  |---|---|
  | `org.openedx.frontend.year_in_review.header.v1` | page header |
  | `org.openedx.frontend.year_in_review.section.v1` | one audience section (`audience` prop) |
  | `org.openedx.frontend.year_in_review.stat_card.v1` | each card (`stat` prop) |
  | `org.openedx.frontend.year_in_review.footer.v1` | page footer |

  ```python
  from tutormfe.hooks import PLUGIN_SLOTS

  PLUGIN_SLOTS.add_items(
      [
          (
              "year-in-review",
              "org.openedx.frontend.year_in_review.footer.v1",
              """
        { op: PLUGIN_OPERATIONS.Insert,
          widget: { id: 'share', type: DIRECT_PLUGIN, RenderWidget: () => <a href="/share">Share</a> } }""",
          ),
      ]
  )
  ```
- **Cards per stat type or id**: `frontend/src/components/cards/registry.js` maps a stat's `type`
  (or a specific `id`) to a React component; new types fall back to a generic card.

## Development

```bash
tutor mounts add /path/to/tutor-contrib-year-in-review   # editable install in LMS/CMS
tutor dev launch
cd frontend && npm install && npm start                  # http://apps.local.openedx.io:2030/year-in-review/

pip install -e ".[dev]" && pytest                        # unit tests (no edx-platform needed)
```

The MFE is built by this plugin in its own stages of the `mfe` image (patch
`mfe-dockerfile-production-final`), because tutor-mfe builds MFEs from a repository root and this
one lives in `frontend/`.
