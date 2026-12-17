import { getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient, getHttpClient } from '@edx/frontend-platform/auth';

const apiUrl = (path) => `${getConfig().LMS_BASE_URL}/api/year-in-review/v1/${path}`;

export const getReviewUrl = () => apiUrl('me/');
export const getEnableSharingUrl = () => apiUrl('me/share/enable/');
export const getSharedReviewUrl = (shareId) => apiUrl(`shared/${encodeURIComponent(shareId)}/`);

let overrides = {};

/**
 * Serves the API from local functions instead of the LMS: `{ review(), sharedReview(shareId),
 * enableSharing() }`, each optional. Only the development fixture mode (`src/dev/fixture.js`,
 * never in a production build) calls it.
 */
export function overrideApi(sources) {
  overrides = sources && typeof sources === 'object' ? { ...sources } : {};
}

/** Serves the user's review from `load()` instead of the LMS (fixture mode). */
export function overrideReviewSource(load) {
  overrideApi({ ...overrides, review: typeof load === 'function' ? load : undefined });
}

/** The signed-in user's review (`GET me/`). */
export async function fetchYearInReview() {
  if (overrides.review) { return overrides.review(); }
  const { data } = await getAuthenticatedHttpClient().get(getReviewUrl());
  return data;
}

/**
 * A review its owner shared (`GET shared/<id>/`), fetched without credentials: anyone may see
 * it. Resolves to `{ available: false }` when it is not shared (404).
 */
export async function fetchSharedYearInReview(shareId) {
  try {
    if (overrides.sharedReview) { return await overrides.sharedReview(shareId); }
    const { data } = await getHttpClient().get(getSharedReviewUrl(shareId), { withCredentials: false });
    return data;
  } catch (error) {
    if (error?.response?.status === 404 || error?.customAttributes?.httpErrorStatus === 404) {
      return { available: false, public: true };
    }
    throw error;
  }
}

/**
 * Shares the signed-in user's review of the year shown (`POST me/share/enable/`, no body: the LMS
 * takes the user from the login): `{ enabled: true, share_url }`. Idempotent: the same link each time.
 */
export async function enableSharing() {
  if (overrides.enableSharing) { return overrides.enableSharing(); }
  const { data } = await getAuthenticatedHttpClient().post(getEnableSharingUrl());
  return data;
}
