import { act, renderHook, waitFor } from '@testing-library/react';

import useYearInReview, { MAX_POLLS, POLL_INTERVAL_MS } from './useYearInReview';
import { fetchYearInReview } from './api';

jest.mock('./api');
jest.mock('@edx/frontend-platform/logging', () => ({ logError: jest.fn() }));

const review = (pending) => ({
  available: true, year: 2026, stats: [], pending,
});

describe('useYearInReview', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    fetchYearInReview.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('does not poll when nothing is pending', async () => {
    fetchYearInReview.mockResolvedValue(review([]));
    const { result } = renderHook(() => useYearInReview());
    await waitFor(() => expect(result.current.status).toBe('loaded'));
    expect(result.current.polling).toBe(false);
    await act(async () => { jest.advanceTimersByTime(POLL_INTERVAL_MS * 2); });
    expect(fetchYearInReview).toHaveBeenCalledTimes(1);
  });

  it('polls while stats are pending and stops polling when they arrive', async () => {
    fetchYearInReview.mockResolvedValueOnce(review(['library_publishes'])).mockResolvedValue(review([]));
    const { result } = renderHook(() => useYearInReview());
    await waitFor(() => expect(result.current.polling).toBe(true));
    await act(async () => { jest.advanceTimersByTime(POLL_INTERVAL_MS); });
    await waitFor(() => expect(result.current.review.pending).toEqual([]));
    expect(result.current.polling).toBe(false);
    expect(fetchYearInReview).toHaveBeenCalledTimes(2);
  });

  it('stops polling (and reports it) after the last poll, even if stats are still pending', async () => {
    fetchYearInReview.mockResolvedValue(review(['library_publishes']));
    const { result } = renderHook(() => useYearInReview());
    await waitFor(() => expect(result.current.polling).toBe(true));
    for (let i = 0; i < MAX_POLLS; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await act(async () => { jest.advanceTimersByTime(POLL_INTERVAL_MS); });
    }
    await waitFor(() => expect(fetchYearInReview).toHaveBeenCalledTimes(MAX_POLLS + 1));
    await waitFor(() => expect(result.current.polling).toBe(false));
    expect(result.current.review.pending).toEqual(['library_publishes']);
    await act(async () => { jest.advanceTimersByTime(POLL_INTERVAL_MS * 3); });
    expect(fetchYearInReview).toHaveBeenCalledTimes(MAX_POLLS + 1);
  });

  it('keeps the review and stops polling when a poll fails', async () => {
    fetchYearInReview.mockResolvedValueOnce(review(['library_publishes'])).mockRejectedValue(new Error('down'));
    const { result } = renderHook(() => useYearInReview());
    await waitFor(() => expect(result.current.polling).toBe(true));
    await act(async () => { jest.advanceTimersByTime(POLL_INTERVAL_MS); });
    await waitFor(() => expect(result.current.polling).toBe(false));
    expect(result.current.status).toBe('loaded');
  });

  it('reports an error when the first load fails', async () => {
    fetchYearInReview.mockRejectedValue(new Error('down'));
    const { result } = renderHook(() => useYearInReview());
    await waitFor(() => expect(result.current.status).toBe('error'));
  });
});
