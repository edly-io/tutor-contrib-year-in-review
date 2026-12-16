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
| `YEAR_IN_REVIEW_RECOMPUTE_DELAY` | `300` | seconds between a change to a stat's data (a signal in its `recompute_on`) and the recompute of that user's stored review; a burst of changes costs one task |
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
(`https://…` or `/…`), `animations` (`full`, `reduced` or `off`), `music` (`{"mode": "random" |
"first" | "off", "tracks": [URLs]}`, see [Music](#music)). Invalid values are ignored. The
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
    illustration = "chat"  # built-in MFE artwork for its slide (see "Slide backgrounds")
    # Recompute a user's stored result when this changes (see "Recompute on change").
    recompute_on = (("django.db.models.signals.post_save", "forum.Post"),)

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
`highlight` `{"label", "value"}`, `pair` `{"values": [{"label", "value"}, ...]}` (2 or 3 parts).

A `pair` shows two or three numbers side by side, e.g. feedback given and received:

```python
class Feedback(BaseStat):
    id = "feedback"
    title = _("Feedback")
    type = StatType.PAIR
    illustration = "chat"

    def compute(self, ctx):
        given, received = ...
        return {"values": [{"label": _("given"), "value": given}, {"label": _("received"), "value": received}]}
```

It is empty when every part is 0. Its summary line names each part: `value` is
`"12 given · 8 received"` and `parts` the numbers with their labels (the summary card shows them
part by part).

Other class attributes:
- `illustration`: name of a built-in MFE illustration for the slide when there is no
  `background_image`: `microphone`, `chat`, `badge`, `certificate`, `clipboard`, `people`, or the
  art of the built-in stats (`books`, `checklist`, `trophy`, `diploma`, `calendar`, `flame`,
  `team`, `library`, `medal`, `celebration`, `lightbulb`). Sent as `illustration` in the API.
- `recompute_on` and `users_from_signal()`: see below.

### Recompute on change

Stored results of an unfinished year are otherwise recomputed only after `SNAPSHOT_TTL`. A stat
that lists the signals that change its data in `recompute_on` is recomputed soon after a change:

```python
recompute_on = (
    "openedx_events.learning.signals.CERTIFICATE_CREATED",  # a Signal, by dotted path
    ("django.db.models.signals.post_save", "feedback.MemberFeedbackResponse"),  # (signal, "app_label.Model")
)
```

Each item is the dotted path of a Django `Signal` (openedx-events `OpenEdxPublicSignal`s
included), or a `(signal path, sender)` tuple, where the sender is `"app_label.ModelName"` or a
class. Model signals (`post_save`, `post_delete`...) need a sender; one without is logged and
skipped, as is any path that cannot be imported or model that is not installed.

At startup (`AppConfig.ready`) the plugin connects these signals for the stats that run in this
service, are not in the settings' `DISABLED_STATS` and are available (`required_apps`). When one
fires:

1. `users_from_signal(signal, sender, **kwargs)` (a classmethod) gives the ids of the users whose
   review changed. The default reads the `user` / `user_id` arguments (a user or an id),
   `instance.user_id` (model signals; `raw` fixture loads are ignored), and the `user` (`.id`) or
   `user_id` of openedx-events data (`certificate.user.id`, `grade.user_id`...). Override it for
   other shapes, e.g. both people of a feedback:

   ```python
   @classmethod
   def users_from_signal(cls, signal, sender, instance=None, **kwargs):
       return {instance.sender_id, instance.receiver_id} if instance else set()
   ```

2. Only users who already have a stored review for the current year (UTC) and the stat's service
   are considered: users who never opened theirs cost nothing.
3. The first change enqueues one `compute_user_review` task (`force=True`, only the changed
   stats), `RECOMPUTE_DELAY` seconds later; later changes before it runs add their stat ids to
   that task through a cache key per (service, user, year), so a burst costs one task. The task
   clears the key when it starts.

The receiver never raises into the code that sent the signal: errors are logged. The built-in
learner stats recompute on `BlockCompletion` saves (completion stats), `COURSE_ENROLLMENT_CREATED`,
`COURSE_PASSING_STATUS_UPDATED` and `CERTIFICATE_CREATED` (openedx-events). The cache must be
shared by the web and worker processes (Open edX uses Redis or Memcached).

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

The MFE shows the review as a story: full-screen slides, one at a time, like the "wrapped" stories
of music and fitness apps. It is built from Paragon 23 components and design tokens (`--pgn-*`), so
the platform's brand restyles it; the theme, the slot plugins and the animation overrides below
change it further without a fork, and the theme and animations need no rebuild of the `mfe` image
when set from the site settings.

### Paragon and brand styles

Like the other Paragon 23 MFEs, the app does not compile Paragon's CSS into its bundle:
frontend-platform's `AppProvider` adds the Paragon and brand stylesheets to the page at runtime,
from the MFE config `PARAGON_THEME_URLS`. Without that setting it loads nothing, which leaves the
header and footer unstyled. So when the deployment does not set `PARAGON_THEME_URLS`, the app sets
it to `{}`, which makes frontend-platform use the stylesheets built with the app: Paragon's and the
installed `@edx/brand` package's, when that package ships its CSS (`@openedx/brand-openedx` does).

- Default Open edX: nothing to do.
- Your own brand: either install a brand package that ships compiled CSS (`dist/core.css`,
  `dist/light.css`, like `@openedx/brand-openedx` 1.3+) as `@edx/brand` when building the MFE, or
  point `PARAGON_THEME_URLS` at your CSS in the MFE config (frontend-platform's format, with
  `core.urls.brandOverride` and `variants.light.urls.brandOverride`). An SCSS-only brand package
  is not picked up at runtime.
- In any case the story's colors, logo and intro picture come from the `THEME` setting (below)
  and the site's `LOGO_URL` / `LOGO_WHITE_URL`.

### Theme

`THEME` (see [Configuration](#configuration)) is sent with the review and set as CSS variables on
the page root, over the brand tokens. Keys left out keep the brand look.

| `THEME` key | CSS variable | Default (token) | Used for |
|---|---|---|---|
| `primary` | `--yir-primary` | `--pgn-color-primary-base` | slide gradients, illustrations, progress bars |
| `accent` | `--yir-accent` | `--pgn-color-brand-base` | other end of the gradients, highlights in illustrations, highlighted bar, confetti |
| `background` | `--yir-bg` | `--pgn-color-light-200` | page background; a dark one also makes the summary slide dark |
| `text` | `--yir-text` | `--pgn-color-body-base` | text on light slides |
| `logo_url` | | the site logo | logo on the intro and summary slides |
| `hero_image_url` | | intro illustration | picture behind the intro slide |
| `animations` | | `full` | `full`, `reduced` (cross-fades only, no auto-advance) or `off` (no motion, no auto-advance) |
| `music` | | `{"mode": "random"}` | background music of the story, see [Music](#music) |

Text on `primary` and `accent` (`--yir-on-primary`, `--yir-on-accent`) is the white or near-black
token with the better contrast for the given color. Users whose system asks for reduced motion get
`reduced` whatever the theme says.

**Logo.** `theme.logo_url` when set; otherwise the site logo from the MFE config: on dark slides
`LOGO_WHITE_URL` (when it differs from `LOGO_URL`, else `LOGO_URL` on a light plate), on light
slides `LOGO_URL`.

### The story

- **Slides**: an intro (logo, the year, a greeting), one slide per stat with something to show, in
  the API order, and a summary of the year (each stat's `summary` line, custom stats included,
  with the logo, the year and a "Watch again" button).
- **Controls**: segmented progress bars at the top; slides advance by themselves (per-slide
  durations, see `storyTimer` below) and pause while pressed and held, hovered with a mouse, while
  a keyboard user is in the story, or with the pause button. Tap the left or right half (mirrored
  in right-to-left languages), swipe, or use the arrow keys, Home and End. With `reduced` or `off`
  motion the story does not advance by itself until the user presses play.
- **Accessibility**: each slide is a labelled group ("Days you learned, slide 5 of 13"); numbers
  and titles are in the DOM with their final values (animations are hidden from screen readers);
  slide changes are announced while the story is paused.
- **Layout**: on its own, the page has the Open edX header (`@edx/frontend-component-header`) and
  footer (`@edx/frontend-component-footer`'s `FooterSlot`, so the platform-wide
  `org.openedx.frontend.layout.footer.v1` slot applies too) with the story between them: a 9:16
  card centered in the space under the header on large screens, the full width on phones. In an
  iframe the page is *embedded*: no header or footer, the story fills the frame (portrait or
  landscape). `?embed=1` forces this layout (e.g. to preview it), `?embed=0` forces the full page.
- **Development fixture**: with `npm start` (not in production builds), `?fixture=1` shows the
  page with sample data and no LMS or login. Add `theme=maroon`, `animations=reduced|off`,
  `image=1` / `image=broken` (a stat picture that loads or fails), `fixture=empty`,
  `fixture=pending`, `dir=rtl`, `embed=1` (see `src/dev/fixture.js`).

### Music

The story plays soft background music in a loop, with a sound on/off button next to the pause
button ("Turn sound off" / "Turn sound on" for screen readers). It uses the browser's own
`<audio>` element: no player library.

- **Autoplay check**: before the story starts, the page asks the browser whether it may play
  sound by itself. With `navigator.getAutoplayPolicy('mediaelement')` (Firefox) the answer is
  immediate: `allowed` -> yes, `allowed-muted` or `disallowed` -> no. Elsewhere the page calls
  `play()` on the music itself, at volume 0: it plays -> yes; it is refused (`NotAllowedError`) ->
  no; no answer within 2 s -> no; any other error (the track does not load...) -> the story starts
  without music. Meanwhile the stage shows only the intro's background (no flash of the intro).
  - **Yes**: the story starts with the music, which fades in over about 2 s to a low volume (0.35).
  - **No**: the **start screen** (below) asks the user to press play.
  - No check, and no start screen, when no sound is wanted: `music` `mode` `off` (or no track),
    the user muted the music before, or reduced motion (below).
- **Start screen**: the intro's frame (its background and illustration, the logo on its plate),
  "Your 2026 in review", "Your highlights are ready. Press play to relive them." (message
  `yearInReview.start.hint`; an empty translation shows no line) and a big round play button in
  the theme's accent colors, with pulsing rings, a sweep of light and orbiting sparkles. The button
  ("Play your 2026 year in review with music" for screen readers) has the focus when the screen
  appears, works with Enter and Space, and plays the music within the press (the user's gesture
  is what lets it play), saves the sound as on, and starts the story from its first slide (the
  intro's animations and its timer start then, not before); the screen pops and zooms away into
  the intro. The pointer resting where the button was does not pause the story. Its motion is in
  the `startGate`, `startButton`, `startHalo`, `startShimmer`, `startOrbit` and `startSparkle`
  animations, and a plugin can replace it (slot `org.openedx.frontend.year_in_review.start.v1`).
- **Playback**: the music fades out while the story is paused (pause button, or a press held on
  the story), while the tab is hidden and when the user mutes it, fades back in on resume, and
  stops when the page is left. Audio that fails to load or play stays silent; nothing else
  changes. If the browser still refuses to play, the music starts at the user's next interaction
  with the page.
- **Choice remembered**: the button's choice is saved in the browser (`localStorage` key
  `yir-sound`), so a user who muted the music finds it muted on the next visit (and gets no start
  screen).
- **Reduced motion**: with the theme's `animations` set to `reduced` or `off`, or the system's
  "reduce motion" setting, the music does not start by itself and the story waits for its play
  button, as before; the sound button still turns the music on. Only a user who turned the sound
  on before gets it by itself: then, when the browser blocks it, the start screen appears without
  its decorative motion (a still glow and sparkles: no pulse, sweep or orbit), and after the press
  the story waits for its play button.
- **Embedded**: an iframe must allow autoplay (`allow="autoplay; fullscreen"`), or the start screen
  is shown in the frame.

`THEME` `music` chooses the track:

| Key | Values | Default |
|---|---|---|
| `mode` | `random` (one track per visit, among the configured and built-in tracks), `first` (the first configured track, else the built-in one), `off` (no music and no sound button) | `random` |
| `tracks` | list of `https://…` or root-relative `/…` audio URLs (MP3, M4A/AAC or Ogg, as the browsers you target support), played before the built-in tracks | `[]` |

```bash
tutor config save --set 'YEAR_IN_REVIEW_THEME={"music": {"mode": "first", "tracks": ["/static/music/our-anthem.mp3"]}}'
```

Invalid modes and track URLs (`http://`, `//host/…`, other schemes) are dropped with a warning.
Like the rest of the theme, a site can set its own `music` in its SiteConfiguration; it replaces
the settings' value as a whole. To ship another built-in track instead, add the file under
`frontend-app-year-in-review/src/music/` and list it in `src/music/tracks.js`
(`new URL('./file.m4a', import.meta.url).href`: webpack emits it with a hashed name), then rebuild
the `mfe` image.

The built-in track, `warm-pages.m4a` (about 38 s, a seamless loop, about 0.5 MB), is original music
generated by `tools/music/compose_soft.py` ("warm_pages", with `tools/music/compose.py`).
Run the script again to change it.

### Slide backgrounds and illustrations

Every slide has original SVG artwork bundled with the app (each in its own small chunk, loaded
when the slide, or the one before it, is shown), drawn with the theme colors. A stat slide's
background is, in this order:

1. the stat's `background_image` from the API, set on the stat class in Python (an absolute URL
   or a `/path` on the LMS). To give a built-in stat a picture, override the stat and keep its id
   (see [Overriding a stat](#overriding-a-stat)):

   ```python
   class TIActiveDays(ActiveDays):  # still "active_days"
       background_image = "/static/images/year-in-review/active-days.jpg"
   ```

   A picture that fails to load falls back to the illustration;
2. the illustration the stat names in `illustration` (an unknown name is skipped): `microphone`,
   `chat`, `badge`, `certificate`, `clipboard`, `people`, the art of the built-in stats by name
   (see [Adding a stat](#adding-a-stat)), or one registered with `registerIllustration({ name })`;
3. the illustration registered for the stat id (all built-in stats have one);
4. the illustration of the stat type (`number`, `list`, `bars`, `heatmap`, `highlight`, `pair`);
5. the default illustration.

The intro uses `THEME.hero_image_url`, else the classroom illustration: a scene in three depth
layers (wall and window, the lesson screen and teacher, the learners at their desks) with a glow
and dust motes in the light. With full motion the layers drift at different speeds (parallax),
the glows breathe and the motes float; with reduced or no motion it is still (CSS in
`src/index.scss`, `.yir-art--scene`, active only when the page's `data-animations` is `full`). The
platform logo on the intro sits on a light plate (the regular `LOGO_URL`, or `THEME.logo_url`), so
it stays readable over the dark art whatever its colors; with only a white logo the plate is dark.
The summary has its own illustration.
Pictures get a darker scrim so the text stays readable. A fork or a plugin can add or replace
illustrations (`src/illustrations/index.jsx`):

```js
import { registerIllustration } from './illustrations';

registerIllustration({ name: 'podium', component: Podium });      // for stats with illustration = "podium"
registerIllustration({ id: 'speeches_given', component: Podium });
registerIllustration({ type: 'radar', load: () => import('./RadarArt') });  // lazy-loaded
registerIllustration({ slide: 'intro', component: MyClassroom });
```

### Plugin slots

Configured with tutor-mfe's `PLUGIN_SLOTS` filter for the MFE name `year-in-review`
(`frontend-plugin-framework`). Each slot's default content is the widget `default_contents`.

| Slot id | Default content | Plugin props |
|---|---|---|
| `org.openedx.frontend.year_in_review.animations.v1` | the `AnimationProvider`, wrapping the whole page | `AnimationProvider`, `defaultAnimations` |
| `org.openedx.frontend.year_in_review.header.v1` | Open edX header (none when embedded) | `review` (null while loading), `embedded` |
| `org.openedx.frontend.year_in_review.start.v1` | the start screen, shown over the stage when the browser blocks the music (see [Music](#music)) | `review`, `start` (call it from a click or key handler: plays the music and starts the story) |
| `org.openedx.frontend.year_in_review.hero.v1` | content of the intro slide: logo, year, greeting | `review`, `stats` (the ones with a slide), `headline` (a stat or null) |
| `org.openedx.frontend.year_in_review.stat_card.v1` | content of each stat slide: title, description, visual | `stat`, `index` (0-based), `total` |
| `org.openedx.frontend.year_in_review.summary.v1` | content of the summary slide | `review`, `stats`, `summaries` (`[{ id, type, label, value, unit }]`), `replay` |
| `org.openedx.frontend.year_in_review.footer.v1` | Open edX footer (none when embedded) | `review`, `embedded` |

The slide slots replace the content only: the background, scrim, progress bars and controls stay.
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
        # Your own intro.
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
        widget: { id: 'my_intro', type: DIRECT_PLUGIN, priority: 50,
                  RenderWidget: ({ review, headline }) => <h1>{review.year}: {headline?.title}</h1> } }""",
        ),
    ]
)
```

### Animations

All the motion is in `frontend-app-year-in-review/src/animations/` (framer-motion, loaded with
`LazyMotion` + `domAnimation`). Components ask for an animation by name with `useAnimation(name)`;
the defaults (`src/animations/defaults.js`) are framer-motion variants (`hidden` -> `visible`, and
`enter`/`center`/`exit` for slide transitions), animating only opacity and transforms:

| Name | Element | Name | Element |
|---|---|---|---|
| `slide` | slide transition at full motion (`custom` = direction) | `number` | count-up of big numbers (options `duration`, `delay`) |
| `slideFade` | slide transition with reduced motion (cross-fade) | `introYear` | the year counting up on the intro (options `from`, `duration`, `delay`) |
| `slideArt` | background artwork settling in | `summaryList`, `summaryItem` | summary lines, staggered |
| `slideText` | slide text block (staggers its items) | `bars`, `bar` | bar chart, each bar growing |
| `slideItem` | each line of a slide | `heatmap`, `heatmapCell` | calendar, cells filling in a wave (`custom` = column + row) |
| `slideWords`, `slideWord` | titles revealed word by word | `list`, `chip` | list chips popping in |
| `slideValue` | the big value of a stat | `confetti` | burst on milestone slides (options `particles`, `spread`) |
| `storyTimer` | options, not variants: seconds per slide (below) | `notice` | "still being prepared" notice |
| `pair`, `pairPart` | pair visual: its parts popping in one after the other | `pairDivider`, `pairBar` | the divider between parts growing, each part's bar filling |
| `confettiShower`, `confettiPiece` | confetti falling over the whole summary card each time it opens (options `pieces`, at most 150, `duration`, `spread`) and each piece's sway and spin | `startGate` | the start screen: fades in, then zooms away (`exit`) once play is pressed |
| `startButton` | its play button: pops in, `hover` (also on focus), `tap`, and its `exit` pop | `startHalo` | rings pulsing out of the button, full motion only (option `rings`, at most 4; `custom` = ring index) |
| `startShimmer` | the sweep of light across the button, full motion only | `startOrbit`, `startSparkle` | the sparkles turning around the button and twinkling (option `sparkles`, at most 8; still with reduced or no motion) |

`storyTimer` sets how long each slide stays before the next: `intro`, `summary` (0 = stays),
per type (`number`, `list`, `bars`, `heatmap`, `highlight`, `pair`), per stat id (`'id:active_days': 10`)
and `default`; `autoplay` (full motion, default `true`), `autoplayReduced` and `autoplayOff`
(default `false`).

Overrides are merged over the defaults name by name and label by label: a label you give replaces
that label, `null` for a label removes it, `null` for a name turns that animation off, and new
names are kept (for your own slides). There are two ways:

1. **MFE config** (`getConfig().YEAR_IN_REVIEW_ANIMATIONS`), e.g. from tutor-mfe's `env.config.jsx`:

   ```python
   from tutor import hooks

   hooks.Filters.ENV_PATCHES.add_item(
       (
           "mfe-env-config-runtime-definitions-year-in-review",
           """
       config.YEAR_IN_REVIEW_ANIMATIONS = {
         slideWord: { hidden: { opacity: 0, y: 40 } },   // titles rise from further down
         storyTimer: { default: 8, 'id:activity_heatmap': 12 },
         confetti: { particles: 40 },
         confettiShower: { pieces: 40 },                 // or null: no confetti on the summary
         heatmapCell: null,                              // calendar without the wave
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
           fn: (widget) => ({ ...widget, content: { variants: { slideItem: { hidden: { opacity: 0, x: -40 } } } } }) }""",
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
setting still apply (`reduced`: fades only, with no movement, count-up or confetti; `off`: no
motion), and screen readers always get the final numbers and titles.

### Stat visuals per type or id

`frontend-app-year-in-review/src/components/cards/registry.js` maps a stat's `type` (or a specific
`id`) to the component that draws its visual on the slide (under the title and description);
types without one fall back to a generic visual that shows `value` (and `label`). The component
gets `stat` and can use `CountUp`, `useAnimation` and `withParent` from `src/animations`:

```js
import { registerCard } from './components/cards/registry';
import { registerStatIcon } from './components/cards/icons';
import { Mic } from '@openedx/paragon/icons';

registerCard({ type: 'radar', component: RadarCard, isEmpty: (stat) => !stat.data.axes?.length });
registerCard({ id: 'speeches_given', component: SpeechesCard });
registerStatIcon({ id: 'speeches_given', icon: Mic });
registerStatIcon({ illustration: 'podium', icon: Mic });  // icon by illustration name (after id, before type)
```

The built-in `pair` visual shows two or three numbers side by side, each counting up with its
label, a divider between them and a bar with each part's share of the largest; it is a list for
screen readers ("12 given", "8 received").

A stat gets no slide when it is empty by the backend's rule (`data` missing, `value` 0 with no
`items`, all-zero `values` or pair parts, no non-zero `days`; `src/data/isEmpty.js`), or by the `isEmpty` given
with its visual. The "still being prepared" notice is shown while pending stats are polled (every
15 s, at most 8 times); their slides are added as they arrive (the story stays on the current
slide), and stats that never arrived are simply not shown.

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
