# Year in Review for Open edX

A yearly recap of each user's activity: courses joined, learning streaks, certificates, a learning
calendar and, for course authors, course teams joined and library publishes. Extensible with new
stats and a customizable UI.

One repository, installed with Tutor:

| Folder | What | Where it runs |
|---|---|---|
| `year_in_review/` | Django app (`lms.djangoapp` + `cms.djangoapp`): stats, snapshots, REST API | LMS and CMS images |
| `frontend-app-year-in-review/` | Micro-frontend `year-in-review`, registered in tutor-mfe's `MFE_APPS`, served at `https://{MFE_HOST}/year-in-review/` | `mfe` image (dev: its own container) |
| `tutor_year_in_review/` | Tutor plugin that installs, builds and configures the two above | the host, next to `tutor` |

## Install

```bash
pip install "tutor-contrib-year-in-review[tutor] @ git+https://github.com/edly-io/tutor-contrib-year-in-review.git"
tutor plugins enable mfe year_in_review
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
| `YEAR_IN_REVIEW_ENABLED` | `true` | feature switch |
| `YEAR_IN_REVIEW_WINDOW_START` | `"12-01"` | `MM-DD` |
| `YEAR_IN_REVIEW_WINDOW_END` | `"01-31"` | `MM-DD`, inclusive |
| `YEAR_IN_REVIEW_DISABLED_STATS` | `["library_publishes"]` | stat ids hidden everywhere (`[]` to enable all; `library_publishes` needs a CMS Celery worker) |
| `YEAR_IN_REVIEW_SNAPSHOT_TTL` | `86400` | seconds before a stored result of an unfinished year is recomputed |
| `YEAR_IN_REVIEW_THEME` | `{}` | look of the MFE on top of the brand package, see below |
| `YEAR_IN_REVIEW_CMS_QUEUE` | `"edx.cms.core.default"` | Celery queue of the CMS workers |
| `YEAR_IN_REVIEW_REPOSITORY`, `YEAR_IN_REVIEW_GIT_REF` | this repo, `master` | source used by the image builds |
| `YEAR_IN_REVIEW_MFE_DEV_PORT` | `2030` | port of the MFE dev container (`tutor dev`) |

Per site, add to the site's **SiteConfiguration** (Django admin):

```json
{"YEAR_IN_REVIEW": {"ENABLED": true, "WINDOW_START": "12-15", "DISABLED_STATS": ["activity_heatmap"]}}
```

A site value replaces the setting, except `DISABLED_STATS`: a stat disabled in the settings *or* in
the site is hidden, and `THEME`, merged key by key.

`THEME` keys: `primary`, `accent`, `background`, `text` (CSS colors), `logo_url`, `hero_image_url`
(`https://…` or `/…`), `animations` (`full`, `reduced` or `off`). Invalid values are ignored. The
API sends the theme with the review and the MFE applies it over the Paragon/brand tokens, so no
rebuild is needed:

```bash
tutor config save --set 'YEAR_IN_REVIEW_THEME={"primary": "#772432", "logo_url": "/static/logo.svg"}'
```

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

A stat is never shown when it has nothing to show:
- **not available** in this deployment: its `required_apps` are not installed (or its
  `is_available()` returns `False`). It is not computed, stored or listed as pending. A CMS stat
  is checked by the CMS.
- **empty**: `compute()` returned `None`, or data that `is_empty()` considers empty (`value` 0,
  no `items`, all-zero `values`, no `days`). Override `is_empty()` for custom shapes.
- **failed**: logged; an earlier stored result is shown if there is one.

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

### Overriding a stat

Subclass it and keep its `id`: the subclass replaces it everywhere (`DISABLED_STATS`, stored
results, the frontend card for that id).

```python
from year_in_review.stats.learner import UnitsCompleted


class TIUnitsCompleted(UnitsCompleted):  # still "units_completed"
    def compute(self, ctx): ...
```

Two stats with the same id that do not override each other (two plugins, or two subclasses of
the same stat) stop the service at startup with `ImproperlyConfigured`.

Rules:
- `compute()` must not depend on the site: results are stored per user and year and shared by all
  sites. Use `is_enabled()` for per-site or per-user visibility.
- Import edx-platform (and CMS-only) modules inside `compute()`, not at module level.
- Intermediate base classes set `abstract = True` in their own class body. `CountStat` is a ready
  base for "count this queryset" stats.

`data` shapes per `type`: `number` `{"value", "unit"?}`, `list` `{"value", "items": [{"label"}]}`,
`bars` `{"labels", "values", "highlight_index"?}`, `heatmap` `{"days": {"YYYY-MM-DD": n}}`,
`highlight` `{"label", "value"}`.

## How results are computed

- `GET /api/year-in-review/v1/me/` (LMS) returns the current user's review.
- Results are stored in `UserYearReview`: one row per user, year and service (LMS, CMS), with a JSON
  entry per stat, so the table grows by about one row per user per year. The LMS computes its
  stats on request when missing or older than `SNAPSHOT_TTL`; results computed after the year ended
  are final.
- Stats with `service = "cms"` are computed by a Celery task on the CMS queue; until then they are
  listed in `pending` and the frontend polls.
- To compute and store everyone's stats in advance (recommended when the window opens):

  ```bash
  ./manage.py lms compute_year_in_review [options]   # LMS stats
  ./manage.py cms compute_year_in_review [options]   # CMS stats
  tutor local do compute-year-in-review [options]    # both
  ```

  | Option | |
  |---|---|
  | `--year 2026` | default: the year whose window is open (or last opened) |
  | `--users 3,alice,bob@example.com` | ids, usernames or emails; default: all active users |
  | `--users-file users.txt` | one id, username or email per line (`manage.py` only) |
  | `--active-since 2026-01-01` | only users who logged in since then |
  | `--stats id1,id2` | only these stats |
  | `--force` | recompute results that are still fresh |
  | `--sync` | compute in the command instead of enqueuing Celery tasks |
  | `--batch-size 200` | users per batch: one bulk upsert per batch, and one Celery task per batch without `--sync` |

  It prints a summary and exits with an error when a stat failed.

## Customizing the UI

The MFE is built from Paragon 23 components and design tokens (`--pgn-*`), so your brand package
(`@edx/brand`, set with tutor-mfe like for the other MFEs) restyles it. On top of that, everything
below can be changed without forking it; the theme and the animations need no rebuild of the
`mfe` image when set from the site settings.

### Theme

`THEME` (see [Configuration](#configuration)) is sent with the review and set as CSS variables on
the page root, over the brand tokens. Keys left out keep the brand look.

| `THEME` key | CSS variable | Default (token) | Used for |
|---|---|---|---|
| `primary` | `--yir-primary` | `--pgn-color-primary-base` | hero and featured-card gradient, numbers, bars, heatmap, chips |
| `accent` | `--yir-accent` | `--pgn-color-brand-base` | other end of the gradients, highlighted bar, confetti |
| `background` | `--yir-bg` | `--pgn-color-light-200` | page background (cards, borders and muted text follow it) |
| `text` | `--yir-text` | `--pgn-color-body-base` | text |
| `logo_url` | | `LOGO_WHITE_URL` | logo in the hero |
| `hero_image_url` | | none | picture blended into the hero gradient |
| `animations` | | `full` | `full`, `reduced` (fades only: no movement, count-up or confetti) or `off` |

Text on `primary` and `accent` (`--yir-on-primary`, `--yir-on-accent`) is the white or near-black
token with the better contrast for the given color; with the defaults it is the button text
token of the brand. Users whose system asks for reduced motion get `reduced` whatever the theme
says.

### Page layout

- Outside an iframe the page has the standard Open edX header (`@edx/frontend-component-header`)
  and footer (`@edx/frontend-component-footer`'s `FooterSlot`, so the platform-wide
  `org.openedx.frontend.layout.footer.v1` slot applies too).
- Inside an iframe the page is *embedded*: no header or footer, tight margins. `?embed=1` forces
  this layout (e.g. to preview it), `?embed=0` forces the full page.
- Each section (learner, author...) starts with a featured card; stats and sections with nothing to
  show are not rendered. A "Story" button (`?view=story` to start with it) shows one section per
  screen with progress dots, previous/next buttons, arrow keys (Home/End too) and swipes.

### Plugin slots

Configured with tutor-mfe's `PLUGIN_SLOTS` filter for the MFE name `year-in-review`
(`frontend-plugin-framework`). Each slot's default content is the widget `default_contents`.

| Slot id | Default content | Plugin props |
|---|---|---|
| `org.openedx.frontend.year_in_review.animations.v1` | the `AnimationProvider`, wrapping the whole page | `AnimationProvider`, `defaultAnimations` |
| `org.openedx.frontend.year_in_review.header.v1` | Open edX header (none when embedded) | `review` (null while loading), `embedded` |
| `org.openedx.frontend.year_in_review.hero.v1` | hero: logo, title with the year, greeting, headline stat | `review`, `headline` (a stat or null) |
| `org.openedx.frontend.year_in_review.section.v1` | one audience section and its cards | `audience`, `stats` (non-empty ones) |
| `org.openedx.frontend.year_in_review.stat_card.v1` | each card | `stat` |
| `org.openedx.frontend.year_in_review.footer.v1` | Open edX footer (none when embedded) | `review`, `embedded` |

The header and footer slots are rendered in both layouts: only their default content is left out
when embedded, so an inserted widget can decide with the `embedded` prop.

```python
from tutormfe.hooks import PLUGIN_SLOTS

PLUGIN_SLOTS.add_items(
    [
        # A share link under the footer, on the full page only.
        (
            "year-in-review",
            "org.openedx.frontend.year_in_review.footer.v1",
            """
      { op: PLUGIN_OPERATIONS.Insert,
        widget: { id: 'share', type: DIRECT_PLUGIN, priority: 60,
                  RenderWidget: ({ embedded }) => (embedded ? null : <a href="/share">Share</a>) } }""",
        ),
        # Your own hero.
        (
            "year-in-review",
            "org.openedx.frontend.year_in_review.hero.v1",
            """
      { op: PLUGIN_OPERATIONS.Hide, widgetId: 'default_contents' }""",
        ),
        (
            "year-in-review",
            "org.openedx.frontend.year_in_review.hero.v1",
            """
      { op: PLUGIN_OPERATIONS.Insert,
        widget: { id: 'my_hero', type: DIRECT_PLUGIN, priority: 50,
                  RenderWidget: ({ review, headline }) => <h1>{review.year}: {headline?.title}</h1> } }""",
        ),
    ]
)
```

### Animations

All the motion is in `frontend-app-year-in-review/src/animations/` (framer-motion, loaded with
`LazyMotion` + `domAnimation`). Components ask for an animation by name with `useAnimation(name)`;
the defaults (`src/animations/defaults.js`) are framer-motion variants (`hidden` -> `visible`,
plus `hover` for cards and `enter`/`center`/`exit` for story steps), animating only opacity and
transforms:

| Name | Element | Name | Element |
|---|---|---|---|
| `hero`, `heroItem` | hero and its lines (staggered) | `bars`, `bar` | bar chart, each bar growing |
| `heroImage` | hero picture and glows | `heatmap`, `heatmapCell` | calendar, cells filling in a wave (`custom` = column + row) |
| `heroYear` | year counting up (options `from`, `duration`) | `list`, `chip` | list chips popping in |
| `heroHeadline` | headline stat | `confetti` | burst on milestone cards (options `particles`, `spread`) |
| `section` | section revealed on scroll (staggers its cards) | `notice` | "still being prepared" notice |
| `card` | card entrance and `hover` lift | `story`, `storyDot` | story steps and the active progress dot |
| `number` | count-up of big numbers (option `duration`) | | |

Overrides are merged over the defaults name by name and label by label: a label you give replaces
that label, `null` for a label removes it, `null` for a name turns that animation off, and new
names are kept (for your own cards). There are two ways:

1. **MFE config** (`getConfig().YEAR_IN_REVIEW_ANIMATIONS`), e.g. from tutor-mfe's `env.config.jsx`:

   ```python
   from tutor import hooks

   hooks.Filters.ENV_PATCHES.add_item(
       (
           "mfe-env-config-runtime-definitions-year-in-review",
           """
       config.YEAR_IN_REVIEW_ANIMATIONS = {
         card: { hidden: { opacity: 0, y: 60 }, hover: null },  // bigger entrance, no hover lift
         confetti: { particles: 40 },
         heatmapCell: null,                                     // calendar without the wave
       };""",
       )
   )
   ```

2. **The animations slot**, from a plugin. Modify the default provider's variants:

   ```python
   PLUGIN_SLOTS.add_item(
       (
           "year-in-review",
           "org.openedx.frontend.year_in_review.animations.v1",
           """
         { op: PLUGIN_OPERATIONS.Modify, widgetId: 'default_contents',
           fn: (widget) => ({ ...widget, content: { variants: { section: { hidden: { opacity: 0, x: -40 } } } } }) }""",
       )
   )
   ```

   or wrap it with the `AnimationProvider` given in the plugin props (the inner, default provider
   inherits and keeps the theme's level):

   ```js
   { op: PLUGIN_OPERATIONS.Wrap, widgetId: 'default_contents',
     wrapper: ({ component, pluginProps }) => (
       <pluginProps.AnimationProvider variants={{ chip: { visible: { opacity: 1, scale: 1 } } }}>
         {component}
       </pluginProps.AnimationProvider>
     ) }
   ```

Order of precedence: defaults < `YEAR_IN_REVIEW_ANIMATIONS` < a wrapping provider < Modify
`content.variants`. Whatever the overrides, the theme's `animations` and the user's reduced-motion
setting still apply, and screen readers always get the final numbers.

### Cards per stat type or id

`frontend-app-year-in-review/src/components/cards/registry.js` maps a stat's `type` (or a specific
`id`) to a React component; types without a card fall back to a generic card that shows `value`
(and `label`). A card gets `stat` and `featured`, and can use `CardFrame` (icon, title, entrance,
hover, confetti) and `CountUp` from `src/animations`:

```js
import { registerCard } from './components/cards/registry';
import { registerStatIcon } from './components/cards/icons';
import { Mic } from '@openedx/paragon/icons';

registerCard({ type: 'radar', component: RadarCard, isEmpty: (stat) => !stat.data.axes?.length });
registerCard({ id: 'speeches_given', component: SpeechesCard });
registerStatIcon({ id: 'speeches_given', icon: Mic });
```

A stat is not shown when it is empty by the backend's rule (`data` missing, `value` 0 with no
`items`, all-zero `values`, no non-zero `days`; `src/data/isEmpty.js`), or by the `isEmpty` given
with its card. A section left without cards is not shown. The "still being prepared" notice is
shown while pending stats are polled (every 15 s, at most 8 times) and disappears after the last
poll; stats that never arrived are simply not shown.

## Development

```bash
tutor mounts add /path/to/tutor-contrib-year-in-review                              # editable install in LMS/CMS
tutor mounts add /path/to/tutor-contrib-year-in-review/frontend-app-year-in-review  # MFE from your local copy
tutor dev launch    # MFE with hot reload: http://apps.local.openedx.io:2030/year-in-review/

pip install -e ".[dev]" && pytest   # unit tests (no edx-platform needed)
```

The MFE is an ordinary tutor-mfe app named `year-in-review`: the plugin adds it to `MFE_APPS` with
`version` = `{YEAR_IN_REVIEW_GIT_REF}:frontend-app-year-in-review`, so the image build takes only
that folder of `YEAR_IN_REVIEW_REPOSITORY`. Mounting the folder (its name starts with
`frontend-app-`) makes tutor-mfe use your local copy, both in the `mfe` image build and in the
`year-in-review` dev container. The build runs `npm clean-install`, so keep `package-lock.json`
committed and in sync with `package.json`.
