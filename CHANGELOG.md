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
