const clean = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);

/**
 * The logo to show on a slide, for its background `tone` (`dark` or `light`):
 *
 * 1. `theme.logo_url`, when the site's Year in Review theme sets one (shown as it is);
 * 2. on a dark background, the platform's `LOGO_WHITE_URL`; on a light one, its `LOGO_URL`;
 * 3. otherwise the other platform logo on a small plate that keeps it visible.
 *
 * Tutor sets `LOGO_WHITE_URL` to the same file as `LOGO_URL` unless the operator gives a white
 * logo: then it is not a white logo, and it gets a light plate on dark backgrounds.
 *
 * Returns `{ src, plate }` (`plate`: null, `light` or `dark`), or null when there is no logo.
 */
export default function pickLogo({ theme = null, config = null, tone = 'dark' } = {}) {
  const themeLogo = clean(theme?.logo_url);
  if (themeLogo) { return { src: themeLogo, plate: null }; }
  const regular = clean(config?.LOGO_URL);
  const white = clean(config?.LOGO_WHITE_URL);
  const realWhite = white && white !== regular ? white : null;
  if (tone === 'dark') {
    if (realWhite) { return { src: realWhite, plate: null }; }
    if (regular) { return { src: regular, plate: 'light' }; }
    return null;
  }
  if (regular) { return { src: regular, plate: null }; }
  if (white) { return { src: white, plate: 'dark' }; }
  return null;
}
