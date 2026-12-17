/**
 * Sharing a review: the links of the share panel and its post text. The URL shared everywhere is
 * the LMS page of the review (`share_url` from the API), which carries the preview meta tags and
 * sends people on to the story.
 */

export const MAX_POST_LENGTH = 200;

export const facebookShareUrl = (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;

export const xShareUrl = ({ text, url }) => (
  `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
);

/**
 * The post text: `prefix` (e.g. "My 2026 in review:"), as many `totals` as fit in `maxLength`
 * characters (joined with ", "), then `suffix` (e.g. a hashtag). The totals are kept in order, whole,
 * up to the first that does not fit; with none, the text is the prefix without its trailing colon.
 */
export function buildPostText({
  prefix, totals = [], suffix = '', maxLength = MAX_POST_LENGTH,
}) {
  const end = suffix ? ` ${suffix}` : '';
  // The first totals, in order, up to the first one that does not fit.
  const kept = [];
  totals.every((total) => {
    const fits = `${prefix} ${[...kept, total].join(', ')}${end}`.length <= maxLength;
    if (fits) { kept.push(total); }
    return fits;
  });
  if (!kept.length) { return `${prefix.replace(/[:\s]+$/, '')}${end}`; }
  return `${prefix} ${kept.join(', ')}${end}`;
}

/** Copies `text` to the clipboard: the Clipboard API, else a hidden text area. Resolves to true on success. */
export async function copyText(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      // Not allowed (e.g. in an iframe without clipboard-write): try the fallback.
    }
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  const active = document.activeElement;
  area.focus({ preventScroll: true });
  area.select();
  let copied = false;
  try {
    copied = Boolean(document.execCommand && document.execCommand('copy'));
  } catch (error) {
    copied = false;
  }
  document.body.removeChild(area);
  if (active && typeof active.focus === 'function') { active.focus({ preventScroll: true }); }
  return copied;
}

/** Whether the browser has the Web Share API (phones, some desktops). */
export const canShareNatively = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';
