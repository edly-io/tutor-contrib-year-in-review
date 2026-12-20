const clean = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);

/**
 * The logos to try on a slide, best first, for its background `tone` (`dark` or `light`):
 *
 * 1. `theme.logo_url`, when the site's Year in Review theme sets one (shown as it is);
 * 2. on a dark background, the platform's `LOGO_WHITE_URL`; on a light one, its `LOGO_URL`;
 * 3. the other MFE config logo on a small plate that keeps it visible;
 * 4. the logo the LMS pages show (`branding.logo_url`, sent with the review), on a light plate
 *    on dark backgrounds.
 *
 * The page shows the first one that loads (a broken URL moves on to the next one), and the
 * platform name as text when none does.
 *
 * Tutor sets `LOGO_WHITE_URL` to the same file as `LOGO_URL` unless the operator gives a white
 * logo: then it is not a white logo, and it gets a light plate on dark backgrounds.
 *
 * Returns `[{ src, plate }]` (`plate`: null, `light` or `dark`), without repeated URLs.
 */
export function logoCandidates({
  theme = null, config = null, branding = null, tone = 'dark',
} = {}) {
  const themeLogo = clean(theme?.logo_url);
  const regular = clean(config?.LOGO_URL);
  const white = clean(config?.LOGO_WHITE_URL);
  const realWhite = white && white !== regular ? white : null;
  const platform = clean(branding?.logo_url);

  const list = [];
  if (themeLogo) { list.push({ src: themeLogo, plate: null }); }
  if (tone === 'dark') {
    if (realWhite) { list.push({ src: realWhite, plate: null }); }
    if (regular) { list.push({ src: regular, plate: 'light' }); }
    if (platform) { list.push({ src: platform, plate: 'light' }); }
  } else {
    if (regular) { list.push({ src: regular, plate: null }); }
    if (white) { list.push({ src: white, plate: 'dark' }); }
    if (platform) { list.push({ src: platform, plate: null }); }
  }
  const seen = new Set();
  return list.filter(({ src }) => (seen.has(src) ? false : seen.add(src)));
}

/** The first logo to try (see `logoCandidates`), or null when there is none. */
export default function pickLogo(options = {}) {
  return logoCandidates(options)[0] || null;
}

/** The platform's name: the review's `branding.platform_name`, else the MFE's SITE_NAME. */
export const platformName = ({ config = null, branding = null } = {}) => (
  clean(branding?.platform_name) || clean(config?.SITE_NAME) || ''
);
