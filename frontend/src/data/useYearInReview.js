import { useEffect, useState } from 'react';
import { logError } from '@edx/frontend-platform/logging';

import { fetchYearInReview } from './api';

export const POLL_INTERVAL_MS = 15000;
export const MAX_POLLS = 8;

/**
 * Loads the review; while some stats are `pending` (computed by another service), polls again
 * every POLL_INTERVAL_MS, at most MAX_POLLS times.
 */
export default function useYearInReview() {
  const [state, setState] = useState({ status: 'loading', review: null });

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    let polls = 0;

    const load = async () => {
      try {
        const review = await fetchYearInReview();
        if (cancelled) { return; }
        setState({ status: 'loaded', review });
        if (review.available && review.pending?.length && polls < MAX_POLLS) {
          polls += 1;
          timer = setTimeout(load, POLL_INTERVAL_MS);
        }
      } catch (error) {
        logError(error);
        if (!cancelled) {
          setState((previous) => (previous.review ? previous : { status: 'error', review: null }));
        }
      }
    };

    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return state;
}
