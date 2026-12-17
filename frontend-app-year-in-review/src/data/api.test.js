import { mergeConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient, getHttpClient } from '@edx/frontend-platform/auth';

import {
  enableSharing, fetchSharedYearInReview, fetchYearInReview, overrideApi,
} from './api';

jest.mock('@edx/frontend-platform/auth', () => ({
  getAuthenticatedHttpClient: jest.fn(),
  getHttpClient: jest.fn(),
}));

describe('api', () => {
  const authenticated = { get: jest.fn(), post: jest.fn() };
  const anonymous = { get: jest.fn() };

  beforeEach(() => {
    overrideApi(null);
    mergeConfig({ LMS_BASE_URL: 'http://lms.test' });
    getAuthenticatedHttpClient.mockReturnValue(authenticated);
    getHttpClient.mockReturnValue(anonymous);
    authenticated.get.mockReset().mockResolvedValue({ data: { available: true } });
    authenticated.post.mockReset().mockResolvedValue({ data: { enabled: true, share_url: 'http://lms.test/s/' } });
    anonymous.get.mockReset().mockResolvedValue({ data: { available: true, public: true } });
  });

  it('loads the user\'s review with their credentials', async () => {
    await expect(fetchYearInReview()).resolves.toEqual({ available: true });
    expect(authenticated.get).toHaveBeenCalledWith('http://lms.test/api/year-in-review/v1/me/');
  });

  it('loads a shared review without credentials', async () => {
    await expect(fetchSharedYearInReview('abc-123')).resolves.toEqual({ available: true, public: true });
    expect(anonymous.get).toHaveBeenCalledWith(
      'http://lms.test/api/year-in-review/v1/shared/abc-123/',
      { withCredentials: false },
    );
    expect(authenticated.get).not.toHaveBeenCalled();
  });

  it('treats a 404 as "not shared", other errors as errors', async () => {
    anonymous.get.mockRejectedValueOnce(Object.assign(new Error('404'), { response: { status: 404 } }));
    await expect(fetchSharedYearInReview('x')).resolves.toEqual({ available: false, public: true });
    anonymous.get.mockRejectedValueOnce(Object.assign(new Error('500'), { response: { status: 500 } }));
    await expect(fetchSharedYearInReview('x')).rejects.toThrow('500');
  });

  it('shares the user\'s review with a POST to its own endpoint, with no user in it', async () => {
    await expect(enableSharing()).resolves.toEqual({ enabled: true, share_url: 'http://lms.test/s/' });
    expect(authenticated.post).toHaveBeenCalledWith('http://lms.test/api/year-in-review/v1/me/share/enable/');
  });

  it('can be served locally (fixture mode)', async () => {
    overrideApi({ sharedReview: async (id) => ({ id }), enableSharing: async () => ({ enabled: true }) });
    await expect(fetchSharedYearInReview('local')).resolves.toEqual({ id: 'local' });
    await expect(enableSharing()).resolves.toEqual({ enabled: true });
    expect(authenticated.post).not.toHaveBeenCalled();
    expect(anonymous.get).not.toHaveBeenCalled();
  });
});
