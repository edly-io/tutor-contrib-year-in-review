import { getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';

export const getReviewUrl = () => `${getConfig().LMS_BASE_URL}/api/year-in-review/v1/me/`;

let reviewOverride = null;

/**
 * Serves the review from `load()` instead of the LMS. Only the development fixture mode
 * (`src/dev/fixture.js`, never in a production build) calls it.
 */
export function overrideReviewSource(load) {
  reviewOverride = typeof load === 'function' ? load : null;
}

export async function fetchYearInReview() {
  if (reviewOverride) { return reviewOverride(); }
  const { data } = await getAuthenticatedHttpClient().get(getReviewUrl());
  return data;
}
