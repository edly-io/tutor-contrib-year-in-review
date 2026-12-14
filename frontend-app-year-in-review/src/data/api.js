import { getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';

export const getReviewUrl = () => `${getConfig().LMS_BASE_URL}/api/year-in-review/v1/me/`;

export async function fetchYearInReview() {
  const { data } = await getAuthenticatedHttpClient().get(getReviewUrl());
  return data;
}
