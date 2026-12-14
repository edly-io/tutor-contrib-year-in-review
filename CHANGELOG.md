# Changelog

## 0.1.0 (unreleased)

- Django app (LMS + CMS): BaseStat registry with automatic subclass discovery, settings and
  SiteConfiguration config (window, enable switch, disabled stats), `UserYearReview` snapshots,
  Celery task and `year_in_review_snapshot` command, `GET /api/year-in-review/v1/me/`.
- Built-in stats: courses enrolled, units completed, courses passed, certificates, active days,
  longest streak, activity by month, activity heatmap, course team roles, library publishes.
- MFE in `frontend/` with plugin slots and a card registry per stat type/id.
- Tutor plugin: installs the app, builds and serves the MFE, settings, `do year-in-review-snapshot`.
