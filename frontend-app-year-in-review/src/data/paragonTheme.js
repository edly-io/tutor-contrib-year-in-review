import { getConfig, mergeConfig } from '@edx/frontend-platform';

/**
 * Makes the page load Paragon's CSS (and the brand's) when the deployment does not say where it is.
 *
 * With Paragon 23 and frontend-platform 8, Paragon is no longer compiled into the app's bundle:
 * `AppProvider` adds its `<link>`s at runtime, from `PARAGON_THEME_URLS` (env or MFE config). When
 * that key is missing, frontend-platform loads no theme at all, so the site header and footer (and
 * every Paragon component) render unstyled. Tutor sets no `PARAGON_THEME_URLS`; the core MFEs set
 * `PARAGON_THEME_URLS={}` in their `.env`, which makes frontend-platform fall back to the CSS the
 * build copied from the installed `@openedx/paragon` and `@edx/brand` packages.
 *
 * This does the same, as the `config` handler of `initialize()`: it runs before `env.config` and the
 * runtime MFE config, so a deployment that sets `PARAGON_THEME_URLS` (e.g. CDN URLs with its brand
 * override) still wins.
 */
export default function defaultToInstalledParagonTheme() {
  if (!getConfig().PARAGON_THEME_URLS) {
    mergeConfig({ PARAGON_THEME_URLS: {} });
  }
}
