/**
 * The review's `theme` (from the site settings, already validated by the server) as CSS custom
 * properties set on the page root. They override the defaults of `index.scss`, which come from
 * the Paragon/brand tokens (`--pgn-*`), so unset keys keep the brand look.
 */
export const THEME_COLOR_VARIABLES = {
  primary: '--yir-primary',
  accent: '--yir-accent',
  background: '--yir-bg',
  text: '--yir-text',
};

const SURFACE_ON_CUSTOM_BACKGROUND = {
  '--yir-surface': 'color-mix(in srgb, var(--yir-text) 5%, var(--yir-bg))',
  '--yir-border': 'color-mix(in srgb, var(--yir-text) 14%, transparent)',
  '--yir-muted': 'color-mix(in srgb, var(--yir-text) 72%, var(--yir-bg))',
};

const LIGHT_TEXT = 'var(--pgn-color-white)';
const DARK_TEXT = 'var(--pgn-color-gray-900)';

/** [r, g, b] (0-255) of a hex or rgb()/rgba() color, else null (named colors, hsl...). */
export function parseColor(color) {
  const value = String(color).trim();
  let match = value.match(/^#([0-9a-f]{3,8})$/i);
  if (match) {
    let hex = match[1];
    if (hex.length === 3 || hex.length === 4) { hex = hex.slice(0, 3).split('').map((c) => c + c).join(''); }
    if (hex.length !== 6 && hex.length !== 8) { return null; }
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }
  match = value.match(/^rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)/i);
  if (match) {
    return match.slice(1, 4).map((part) => (part.endsWith('%') ? (parseFloat(part) * 255) / 100 : parseFloat(part)));
  }
  return null;
}

/** WCAG relative luminance (0-1) of a color, or null when it cannot be parsed. */
export function luminance(color) {
  const rgb = parseColor(color);
  if (!rgb) { return null; }
  const [r, g, b] = rgb.map((channel) => {
    const c = Math.min(Math.max(channel, 0), 255) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The token text color (white or near-black) with the better contrast on `color`, or null. */
export function contrastText(color) {
  const lum = luminance(color);
  if (lum === null) { return null; }
  return (1.05 / (lum + 0.05)) >= ((lum + 0.05) / 0.05) ? LIGHT_TEXT : DARK_TEXT;
}

export function themeToCssVars(theme) {
  const vars = {};
  if (!theme || typeof theme !== 'object') { return vars; }
  Object.entries(THEME_COLOR_VARIABLES).forEach(([key, variable]) => {
    if (typeof theme[key] === 'string' && theme[key].trim()) { vars[variable] = theme[key].trim(); }
  });
  ['primary', 'accent'].forEach((key) => {
    const text = vars[THEME_COLOR_VARIABLES[key]] && contrastText(vars[THEME_COLOR_VARIABLES[key]]);
    if (text) { vars[`--yir-on-${key}`] = text; }
  });
  if (vars['--yir-bg']) {
    if (!vars['--yir-text']) {
      const text = contrastText(vars['--yir-bg']);
      if (text) { vars['--yir-text'] = text; }
    }
    // Cards, borders and secondary text follow a custom background (light or dark), so the text
    // color keeps its contrast on them.
    Object.assign(vars, SURFACE_ON_CUSTOM_BACKGROUND);
  }
  return vars;
}

/**
 * Tone of the light slides (the summary): they use the theme's `background`, so they turn dark when
 * that color is dark. `light` by default and for colors that cannot be parsed.
 */
export function lightSlideTone(theme) {
  const background = theme && typeof theme.background === 'string' ? theme.background.trim() : '';
  return background && contrastText(background) === LIGHT_TEXT ? 'dark' : 'light';
}

/** `full`, `reduced` or `off` from the theme; undefined when not set. */
export const themeAnimations = (theme) => (theme && ['full', 'reduced', 'off'].includes(theme.animations)
  ? theme.animations
  : undefined);
