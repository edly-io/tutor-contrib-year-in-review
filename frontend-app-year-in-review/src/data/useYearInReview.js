import { useEffect, useState } from 'react';
import { logError } from '@edx/frontend-platform/logging';

import { fetchSharedYearInReview, fetchYearInReview } from './api';

export const POLL_INTERVAL_MS = 15000;
export const MAX_POLLS = 8;

/**
 * Loads the user's review, or with `shareId` the review someone shared (no login needed; resolves
 * to `{ available: false }` when it is not shared). While some stats are `pending` (computed by
 * another service), polls again every POLL_INTERVAL_MS, at most MAX_POLLS times.
 *
 * Returns `{ status, review, polling }`: `polling` is true while another poll is scheduled, so the
 * "still computing" notice goes away after the last poll (or a failed one) even if stats are still
 * pending; those stats are then simply not shown.
 */
export default function useYearInReview(shareId = null) {
  const [state, setState] = useState({ status: 'loading', review: null, polling: false });

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    let polls = 0;

    const load = async () => {
      try {
        // A shared review (public route): stored results only, nothing pending.
        const review = shareId ? await fetchSharedYearInReview(shareId) : await fetchYearInReview();
        if (cancelled) { return; }
        const polling = Boolean(review.available && review.pending?.length && polls < MAX_POLLS);
        setState({ status: 'loaded', review, polling });
        if (polling) {
          polls += 1;
          timer = setTimeout(load, POLL_INTERVAL_MS);
        }
      } catch (error) {
        logError(error);
        if (!cancelled) {
          setState((previous) => (previous.review
            ? { ...previous, polling: false }
            : { status: 'error', review: null, polling: false }));
        }
      }
    };

    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [shareId]);

  return state;
}
