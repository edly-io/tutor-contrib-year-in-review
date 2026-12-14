/**
 * Whether the page is shown "embedded": inside an iframe, or forced with `?embed=1` (`?embed=0`
 * forces the full page). Embedded pages have no site header or footer and tight margins.
 */
export function isInIframe(win = window) {
  try {
    return win.self !== win.top;
  } catch (error) {
    // Reading `top` of a cross-origin parent throws: we are framed.
    return true;
  }
}

export function isEmbedded(win = window) {
  let param = null;
  try {
    param = new URLSearchParams(win.location.search).get('embed');
  } catch (error) {
    param = null;
  }
  if (param !== null) { return ['1', 'true', 'yes', ''].includes(param.toLowerCase()); }
  return isInIframe(win);
}
