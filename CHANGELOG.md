# Changelog

## 0.1.0 (unreleased)

- Django app (LMS + CMS): BaseStat registry with automatic subclass discovery, settings and
  SiteConfiguration config (window, enable switch, disabled stats), `UserYearReview` snapshots,
  Celery task and `compute_year_in_review` command, `GET /api/year-in-review/v1/me/`.
- Built-in stats: courses enrolled, units completed, courses passed, certificates, active days,
  longest streak, activity by month, activity heatmap, course team roles, library publishes.
- MFE `year-in-review` in `frontend-app-year-in-review/`, registered in tutor-mfe's `MFE_APPS`, with plugin slots
  and a card registry per stat type/id.
- Tutor plugin: installs the app, builds and serves the MFE, settings, `do compute-year-in-review`.
- A subclass that keeps a stat's id overrides it; `required_apps`/`is_available()` and
  `is_empty()` keep stats with nothing to show off the page; `THEME` setting (colors, logo,
  animation level) sent to the MFE; `compute_year_in_review` takes all active users or a list
  (ids, usernames, emails, file), `--stats`, `--force`, `--active-since`.
- Stats: `illustration` (built-in MFE artwork by name, sent in the API), `recompute_on` +
  `users_from_signal()` (signal-driven, debounced Celery recompute of stored reviews for users who
  already have one; `RECOMPUTE_DELAY` setting, Tutor `YEAR_IN_REVIEW_RECOMPUTE_DELAY`, default
  300 s), new `pair` type (`{"values": [{"label", "value"}]}`, summary "12 given · 8 received").
  `compute_user_review` takes `force` and keeps fresh results otherwise. Built-in learner stats
  recompute on BlockCompletion saves and the openedx-events `COURSE_ENROLLMENT_CREATED`,
  `COURSE_PASSING_STATUS_UPDATED` and `CERTIFICATE_CREATED`.
- MFE: intro logo on a plate (readable over the dark art whatever its colors) and a richer
  classroom scene (depth layers with parallax drift, glow, floating motes; still with reduced or
  no motion); confetti shower over the summary card each time it opens (full motion only,
  `confettiShower` / `confettiPiece` animation entries); `pair` visual; illustrations
  `microphone`, `chat`, `badge`, `certificate`, `clipboard`, `people` and resolution of
  `stat.illustration` (after `background_image`, before the art for the id and type); stat icons
  by illustration name.
