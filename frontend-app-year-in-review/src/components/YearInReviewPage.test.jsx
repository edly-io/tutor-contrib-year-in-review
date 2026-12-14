import React from 'react';
import {
  fireEvent, render, screen, within,
} from '@testing-library/react';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import YearInReviewPage, { groupByAudience, visibleStats } from './YearInReviewPage';
import { pickHeadline } from './Hero';
import useYearInReview from '../data/useYearInReview';
import { isEmbedded } from '../data/embed';

jest.mock('../data/useYearInReview');
jest.mock('../data/embed', () => ({ isEmbedded: jest.fn(() => false) }));
jest.mock('@openedx/frontend-plugin-framework', () => ({
  // Render the slot's default content, as when no plugin is configured.
  PluginSlot: ({ children }) => children || null,
}));
jest.mock('@edx/frontend-component-header', () => function SiteHeader() { return <div data-testid="site-header" />; });
jest.mock('@edx/frontend-component-footer', () => ({
  FooterSlot: function SiteFooter() { return <div data-testid="site-footer" />; },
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
      id: 'activity_by_month',
      type: 'bars',
      audience: 'learner',
      title: 'Activity by month',
      data: { labels: ['2026-01', '2026-02'], values: [4, 9], highlight_index: 1 },
    },
    {
      id: 'mystery', type: 'unknown-type', audience: 'author', title: 'Something new', data: { value: 7 },
    },
  ],
};

const loaded = (overrides = {}, polling = false) => {
  useYearInReview.mockReturnValue({ status: 'loaded', review: { ...review, ...overrides }, polling });
};

describe('YearInReviewPage', () => {
  beforeEach(() => {
    isEmbedded.mockReturnValue(false);
  });

  it('renders the hero and a card per stat, grouped by audience, with a fallback for unknown types', () => {
    loaded();
    renderPage();
    // The counting digits are aria-hidden: the heading's name has the final year.
    expect(screen.getByRole('heading', { level: 1, name: 'Your 2026 in review' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Your learning' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Your authoring' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Learning activities completed' })).toBeInTheDocument();
    expect(screen.getByText('Intro')).toBeInTheDocument();
    expect(screen.getByText('and 2 more')).toBeInTheDocument();
    expect(screen.getByText('Something new')).toBeInTheDocument();
  });

  it('gives screen readers the final numbers and a table behind the chart', () => {
    loaded();
    const { container } = renderPage();
    const card = container.querySelector('[data-stat-id="units_completed"]');
    expect(within(card).getByText('42')).toHaveClass('yir-count__final');
    expect(container.querySelector('.yir-bars-chart')).toHaveAttribute('aria-hidden', 'true');
    const table = screen.getByRole('table', { name: 'Activity by month' });
    expect(within(table).getByRole('rowheader', { name: 'February' })).toBeInTheDocument();
    expect(within(table).getByRole('cell', { name: '9' })).toBeInTheDocument();
    expect(screen.getByText('Busiest: February (9)')).toBeInTheDocument();
  });

  it('shows the headline stat in the hero', () => {
    loaded();
    renderPage();
    const headline = screen.getByRole('group', { name: 'Highlight of your year' });
    expect(within(headline).getByText('Learning activities completed')).toBeInTheDocument();
  });

  it('features the first card of a section', () => {
    loaded();
    const { container } = renderPage();
    expect(container.querySelector('[data-stat-id="units_completed"]')).toHaveClass('yir-card--featured');
    expect(container.querySelector('[data-stat-id="courses_enrolled"]')).not.toHaveClass('yir-card--featured');
  });

  it('does not render cards for empty stats, nor sections left without cards', () => {
    loaded({
      stats: [
        ...review.stats.slice(0, 1),
        {
          id: 'courses_passed', type: 'number', audience: 'learner', title: 'Courses passed', data: { value: 0 },
        },
        {
          id: 'course_team_roles', type: 'list', audience: 'author', title: 'Course teams', data: { value: 0, items: [] },
        },
        {
          id: 'activity_heatmap', type: 'heatmap', audience: 'author', title: 'Calendar', data: { days: {} },
        },
      ],
    });
    renderPage();
    expect(screen.getByRole('heading', { level: 3, name: 'Learning activities completed' })).toBeInTheDocument();
    expect(screen.queryByText('Courses passed')).toBeNull();
    expect(screen.queryByText('Course teams')).toBeNull();
    expect(screen.queryByText('Calendar')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Your authoring' })).toBeNull();
    // A single section: no grid/story switch.
    expect(screen.queryByRole('button', { name: /story/i })).toBeNull();
  });

  it('says there is nothing to show when every stat is empty', () => {
    loaded({ stats: [{ id: 'a', type: 'number', data: { value: 0 } }] });
    renderPage();
    expect(screen.getByText('No activity to show for 2026 yet.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });

  it('shows the pending notice only while polling', () => {
    loaded({ pending: ['library_publishes'] }, true);
    const { unmount } = renderPage();
    expect(screen.getByText(/still being prepared/)).toBeInTheDocument();
    unmount();

    // After the last poll the stat is still pending, but the notice is gone.
    loaded({ pending: ['library_publishes'] }, false);
    renderPage();
    expect(screen.queryByText(/still being prepared/)).toBeNull();
  });

  it('does not claim the year is empty while stats are still being computed', () => {
    loaded({ stats: [], pending: ['library_publishes'] }, true);
    renderPage();
    expect(screen.queryByText(/No activity/)).toBeNull();
  });

  it('says when the review is not available', () => {
    useYearInReview.mockReturnValue({ status: 'loaded', review: { available: false }, polling: false });
    renderPage();
    expect(screen.getByText(/not available right now/)).toBeInTheDocument();
  });

  it('shows an error', () => {
    useYearInReview.mockReturnValue({ status: 'error', review: null, polling: false });
    renderPage();
    expect(screen.getByText(/could not load/)).toBeInTheDocument();
  });

  describe('layout', () => {
    it('has the Open edX header and footer on a full page', () => {
      loaded();
      const { container } = renderPage();
      expect(screen.getByTestId('site-header')).toBeInTheDocument();
      expect(screen.getByTestId('site-footer')).toBeInTheDocument();
      expect(container.querySelector('.year-in-review')).toHaveAttribute('data-embedded', 'false');
      expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    });

    it('has no header or footer when embedded', () => {
      isEmbedded.mockReturnValue(true);
      loaded();
      const { container } = renderPage();
      expect(screen.queryByTestId('site-header')).toBeNull();
      expect(screen.queryByTestId('site-footer')).toBeNull();
      expect(container.querySelector('.year-in-review')).toHaveClass('year-in-review--embedded');
    });

    it('applies the theme as CSS variables, the logo and the hero image', () => {
      loaded({
        theme: {
          primary: '#772432', logo_url: 'https://cdn.example.com/logo.svg', hero_image_url: '/hero.jpg',
        },
      });
      const { container } = renderPage();
      const root = container.querySelector('.year-in-review');
      expect(root.style.getPropertyValue('--yir-primary')).toBe('#772432');
      expect(root.style.getPropertyValue('--yir-on-primary')).toBe('var(--pgn-color-white)');
      expect(container.querySelector('.yir-hero__logo')).toHaveAttribute('src', 'https://cdn.example.com/logo.svg');
      expect(container.querySelector('.yir-hero__image')).toHaveAttribute('src', '/hero.jpg');
    });

    it.each([['off', 'off'], ['reduced', 'reduced'], [undefined, 'full']])(
      'uses the theme animations level %s',
      (animations, level) => {
        loaded({ theme: animations ? { animations } : {} });
        const { container } = renderPage();
        expect(container.querySelector('.year-in-review')).toHaveAttribute('data-animations', level);
        // Final numbers only, without counting digits, unless motion is full.
        expect(Boolean(container.querySelector('.yir-count__digits'))).toBe(level === 'full');
        expect(Boolean(screen.queryAllByTestId('confetti').length)).toBe(level === 'full');
      },
    );
  });

  describe('story mode', () => {
    const openStory = () => {
      loaded();
      renderPage();
      fireEvent.click(screen.getByRole('button', { name: 'Story' }));
    };

    it('shows one section at a time with progress dots', () => {
      openStory();
      expect(screen.getByRole('button', { name: 'Story' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('heading', { level: 2, name: 'Your learning' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 2, name: 'Your authoring' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Go to section 1 of 2: Your learning' }))
        .toHaveAttribute('aria-current', 'step');
      expect(screen.getByRole('button', { name: 'Previous section' })).toBeDisabled();
    });

    it('moves with the buttons, the dots and the arrow keys', async () => {
      openStory();
      fireEvent.click(screen.getByRole('button', { name: 'Next section' }));
      expect(await screen.findByRole('heading', { level: 2, name: 'Your authoring' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Go to section 2 of 2: Your authoring' }))
        .toHaveAttribute('aria-current', 'step');

      const region = screen.getByRole('region', { name: 'Your year, one section at a time' });
      fireEvent.keyDown(region, { key: 'ArrowLeft' });
      expect(await screen.findByRole('heading', { level: 2, name: 'Your learning' })).toBeInTheDocument();
      fireEvent.keyDown(region, { key: 'End' });
      expect(await screen.findByRole('heading', { level: 2, name: 'Your authoring' })).toBeInTheDocument();
      fireEvent.keyDown(region, { key: 'Home' });
      expect(await screen.findByRole('heading', { level: 2, name: 'Your learning' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Go to section 2 of 2: Your authoring' }));
      expect(await screen.findByRole('heading', { level: 2, name: 'Your authoring' })).toBeInTheDocument();
      expect(screen.getByText('Your authoring, section 2 of 2')).toBeInTheDocument();
    });

    it('moves with swipes', async () => {
      // jsdom has no PointerEvent: without it the events would carry no coordinates.
      window.PointerEvent = window.PointerEvent || class PointerEvent extends MouseEvent {};
      openStory();
      const viewport = document.querySelector('.yir-story__viewport');
      fireEvent.pointerDown(viewport, { clientX: 300, clientY: 100 });
      fireEvent.pointerUp(viewport, { clientX: 100, clientY: 110 });
      expect(await screen.findByRole('heading', { level: 2, name: 'Your authoring' })).toBeInTheDocument();
    });

    it('goes back to the grid', () => {
      openStory();
      fireEvent.click(screen.getByRole('button', { name: 'All at once' }));
      expect(screen.getByRole('heading', { level: 2, name: 'Your learning' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 2, name: 'Your authoring' })).toBeInTheDocument();
    });
  });
});

describe('groupByAudience', () => {
  it('keeps API order and defaults to learner', () => {
    expect(groupByAudience([{ id: 'a' }, { id: 'b', audience: 'author' }, { id: 'c', audience: 'learner' }]))
      .toEqual([['learner', [{ id: 'a' }, { id: 'c', audience: 'learner' }]], ['author', [{ id: 'b', audience: 'author' }]]]);
  });
});

describe('visibleStats and pickHeadline', () => {
  it('drop empty stats and pick the first positive number that is not a chart', () => {
    const stats = visibleStats([
      { id: 'zero', type: 'number', data: { value: 0 } },
      { id: 'bars', type: 'bars', data: { labels: ['a'], values: [5], value: 5 } },
      { id: 'list', type: 'list', data: { value: 2, items: [] } },
    ]);
    expect(stats.map((s) => s.id)).toEqual(['bars', 'list']);
    expect(pickHeadline(stats).id).toBe('list');
    expect(pickHeadline([])).toBeNull();
  });
});
