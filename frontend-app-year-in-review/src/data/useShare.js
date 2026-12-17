import { useCallback, useRef, useState } from 'react';
import { logError } from '@edx/frontend-platform/logging';

import { enableSharing } from './api';

/**
 * Share state of the user's own review, from the review's `share` block
 * (`{ available, enabled, share_url }`), or none on a shared review:
 *
 *   { available, enabled, shareUrl, status: 'idle' | 'loading' | 'error', enable() }
 *
 * `available`: the user may share now (the share button is shown); `enabled`: they shared it and
 * `shareUrl` is the public page to post. `enable()` asks the LMS to share it (which makes the link
 * the first time); it does nothing when the link is already there or a request is running.
 * Kept by the page, so it survives the story moving between slides.
 */
export default function useShare(initial) {
  const [state, setState] = useState(() => {
    const shareUrl = initial?.share_url || null;
    return {
      enabled: Boolean(initial?.enabled && shareUrl), shareUrl, status: 'idle',
    };
  });
  const running = useRef(false);
  const ready = state.enabled && Boolean(state.shareUrl);
  const enable = useCallback(async () => {
    if (running.current || ready) { return; }
    running.current = true;
    setState((previous) => ({ ...previous, status: 'loading' }));
    try {
      const data = await enableSharing();
      if (!data?.enabled || !data?.share_url) { throw new Error('year_in_review: no share link in the response'); }
      setState({ enabled: true, shareUrl: data.share_url, status: 'idle' });
    } catch (error) {
      logError(error);
      setState((previous) => ({ ...previous, status: 'error' }));
    } finally {
      running.current = false;
    }
  }, [ready]);
  return { available: Boolean(initial?.available), ...state, enable };
}
