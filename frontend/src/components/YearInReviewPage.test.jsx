import React from 'react';
import { render, screen } from '@testing-library/react';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import YearInReviewPage, { groupByAudience } from './YearInReviewPage';
import useYearInReview from '../data/useYearInReview';

jest.mock('../data/useYearInReview');
jest.mock('@openedx/frontend-plugin-framework', () => ({
  // Render the slot's default content, as when no plugin is configured.
  PluginSlot: ({ children }) => children || null,
}));

const renderPage = () => render(<IntlProvider locale="en"><YearInReviewPage /></IntlProvider>);

const review = {
  available: true,
  year: 2026,
  pending: [],
  stats: [
    {
      id: 'units_completed', type: 'number', audience: 'learner', title: 'Learning activities completed', data: { value: 42 },
    },
    {
      id: 'courses_enrolled',
      type: 'list',
      audience: 'learner',
      title: 'Courses you joined',
      data: { value: 3, items: [{ id: 'c1', label: 'Intro' }] },
    },
    {
      id: 'mystery', type: 'unknown-type', audience: 'author', title: 'Something new', data: { value: 7 },
    },
  ],
};

describe('YearInReviewPage', () => {
  it('renders a card per stat, grouped by audience, with a fallback for unknown types', () => {
    useYearInReview.mockReturnValue({ status: 'loaded', review });
    renderPage();
    expect(screen.getByText('Your 2026 in review')).toBeInTheDocument();
    expect(screen.getByText('Your learning')).toBeInTheDocument();
    expect(screen.getByText('Your authoring')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Intro')).toBeInTheDocument();
    expect(screen.getByText('and 2 more')).toBeInTheDocument();
    expect(screen.getByText('Something new')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('says when the review is not available', () => {
    useYearInReview.mockReturnValue({ status: 'loaded', review: { available: false } });
    renderPage();
    expect(screen.getByText(/not available right now/)).toBeInTheDocument();
  });

  it('says when some stats are still pending', () => {
    useYearInReview.mockReturnValue({ status: 'loaded', review: { ...review, pending: ['library_publishes'] } });
    renderPage();
    expect(screen.getByText(/still being prepared/)).toBeInTheDocument();
  });

  it('shows an error', () => {
    useYearInReview.mockReturnValue({ status: 'error', review: null });
    renderPage();
    expect(screen.getByText(/could not load/)).toBeInTheDocument();
  });
});

describe('groupByAudience', () => {
  it('keeps API order and defaults to learner', () => {
    expect(groupByAudience([{ id: 'a' }, { id: 'b', audience: 'author' }, { id: 'c', audience: 'learner' }]))
      .toEqual([['learner', [{ id: 'a' }, { id: 'c', audience: 'learner' }]], ['author', [{ id: 'b', audience: 'author' }]]]);
  });
});
