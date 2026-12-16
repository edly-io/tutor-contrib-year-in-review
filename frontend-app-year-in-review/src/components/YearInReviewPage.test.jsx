import React from 'react';
import {
  act, fireEvent, render, screen, within,
} from '@testing-library/react';
import { mergeConfig } from '@edx/frontend-platform';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import YearInReviewPage, { visibleStats } from './YearInReviewPage';
import { pickHeadline } from './slides/IntroSlide';
import useYearInReview from '../data/useYearInReview';
import { isEmbedded } from '../data/embed';
import DEFAULT_ANIMATIONS from '../animations/defaults';

jest.mock('../data/useYearInReview');
// The illustrations load lazily (tested in src/illustrations); the slides only say which one.
jest.mock('../illustrations', () => ({ ...jest.requireActual('../illustrations'), Illustration: () => null }));
jest.mock('../data/embed', () => ({ isEmbedded: jest.fn(() => false) }));
jest.mock('@openedx/frontend-plugin-framework', () => ({
  // Render the slot's default content, as when no plugin is configured.
  PluginSlot: ({ children }) => children || null,
}));
jest.mock('@edx/frontend-component-header', () => function SiteHeader() { return <div data-testid="site-header" />; });
jest.mock('@edx/frontend-component-footer', () => ({
  FooterSlot: function SiteFooter() { return <div data-testid="site-footer" />; },
}));

// jsdom has no PointerEvent: without it pointer events would carry no coordinates.
if (!window.PointerEvent) { window.PointerEvent = MouseEvent; }

const timer = DEFAULT_ANIMATIONS.storyTimer;
const renderPage = () => render(<IntlProvider locale="en"><YearInReviewPage /></IntlProvider>);
const flush = () => act(async () => { await Promise.resolve(); });
// With full motion and music, the story starts once the browser answered the autoplay check (here
// jsdom's play() resolves: autoplay is allowed).
const renderStarted = async () => {
  const result = renderPage();
  await flush();
  return result;
};

const review = {
  available: true,
  year: 2026,
  pending: [],
  stats: [
    {
      id: 'units_completed',
      type: 'number',
      audience: 'learner',
      title: 'Learning activities completed',
      data: { value: 42 },
      summary: { label: 'Learning activities completed', value: 42 },
    },
    {
      id: 'courses_enrolled',
      type: 'list',
      audience: 'learner',
      title: 'Courses you joined',
      background_image: 'https://cdn.example.com/courses.jpg',
      data: { value: 3, items: [{ id: 'c1', label: 'Intro' }] },
      summary: { label: 'Courses you joined', value: 3 },
    },
    {
      id: 'activity_by_month',
      type: 'bars',
      audience: 'learner',
      title: 'Activity by month',
      data: { labels: ['2026-01', '2026-02'], values: [4, 9], highlight_index: 1 },
      summary: null,
    },
    {
      id: 'speeches_given',
      type: 'radar',
      audience: 'author',
      title: 'Speeches given',
      data: { value: 7, unit: 'days' },
      summary: { label: 'Speeches given', value: 7, unit: 'days' },
    },
  ],
};
const SLIDE_COUNT = review.stats.length + 2;

const loaded = (overrides = {}, polling = false) => {
  useYearInReview.mockReturnValue({ status: 'loaded', review: { ...review, ...overrides }, polling });
};
const story = () => screen.getByRole('region', { name: 'Your year in review' });
const currentSlide = () => screen.getByRole('group', { name: /slide \d+ of \d+/ });
const expectSlide = (title, index) => {
  expect(currentSlide()).toHaveAccessibleName(`${title}, slide ${index} of ${SLIDE_COUNT}`);
};
const tick = (ms) => act(() => { jest.advanceTimersByTime(ms); });

describe('YearInReviewPage', () => {
  beforeEach(() => {
    isEmbedded.mockReturnValue(false);
    mergeConfig({
      SITE_NAME: 'My Campus', LOGO_URL: '/logo.svg', LOGO_WHITE_URL: '/logo-white.svg',
    });
    document.documentElement.removeAttribute('dir');
  });

  describe('slides', () => {
    beforeEach(() => loaded({ theme: { animations: 'off' } }));

    it('starts on the intro: the year, the platform logo on a plate, one progress segment per slide', () => {
      const { container } = renderPage();
      expect(screen.getByRole('heading', { level: 1, name: 'Your 2026 in review' })).toBeInTheDocument();
      expectSlide('Your 2026 in review', 1);
      // The regular logo (made for light backgrounds) on a light plate: readable over the dark art.
      const logo = within(currentSlide()).getByRole('img', { name: 'My Campus' });
      expect(logo).toHaveAttribute('src', '/logo.svg');
      expect(logo.parentElement).toHaveClass('yir-logo--hero', 'yir-logo--plate-light');
      expect(container.querySelectorAll('.yir-progress__segment')).toHaveLength(SLIDE_COUNT);
      expect(container.querySelector('.yir-slide--intro')).toHaveAttribute('data-illustration', 'intro');
      expect(screen.getByRole('button', { name: 'Previous slide' })).toHaveAttribute('aria-disabled', 'true');
    });

    it('shows one stat per slide, with its card from the registry and final values for screen readers', () => {
      renderPage();
      fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
      expectSlide('Learning activities completed', 2);
      const slide = currentSlide();
      expect(within(slide).getByRole('heading', { level: 2, name: 'Learning activities completed' })).toBeInTheDocument();
      expect(within(slide).getByText('42')).toBeInTheDocument();
      expect(within(slide).getByText('Your learning')).toBeInTheDocument();
      expect(within(slide).getByText('1/4')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
      expect(within(currentSlide()).getByText('Intro')).toHaveClass('yir-chip');

      fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
      const table = within(currentSlide()).getByRole('table', { name: 'Activity by month' });
      expect(within(table).getByRole('rowheader', { name: 'February' })).toBeInTheDocument();
      expect(within(currentSlide()).getByText('Busiest: February (9)')).toBeInTheDocument();

      // A type without a card: the generic card.
      fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
      expect(within(currentSlide()).getByText('7')).toBeInTheDocument();
      expect(within(currentSlide()).getByText('days')).toBeInTheDocument();
      expect(within(currentSlide()).getByText('Your authoring')).toBeInTheDocument();
    });

    it('uses the stat picture, else the illustration of its id, then of its type, then the default one', () => {
      renderPage();
      const background = () => currentSlide().querySelector('.yir-slide');
      fireEvent.keyDown(story(), { key: 'ArrowRight' });
      expect(background()).toHaveAttribute('data-illustration', 'id:units_completed');
      fireEvent.keyDown(story(), { key: 'ArrowRight' });
      const slide = background();
      expect(slide).toHaveAttribute('data-background', 'image');
      expect(slide.querySelector('img.yir-slide__image')).toHaveAttribute('src', 'https://cdn.example.com/courses.jpg');
      // The picture fails: the slide falls back to its illustration.
      fireEvent.error(slide.querySelector('img.yir-slide__image'));
      expect(background()).toHaveAttribute('data-illustration', 'id:courses_enrolled');
      expect(background()).toHaveAttribute('data-background', 'illustration');
      fireEvent.keyDown(story(), { key: 'ArrowRight' });
      expect(background()).toHaveAttribute('data-illustration', 'id:activity_by_month');
      fireEvent.keyDown(story(), { key: 'ArrowRight' });
      expect(background()).toHaveAttribute('data-illustration', 'default');
    });

    it('moves with the arrow keys, Home and End, also when nothing has the focus', () => {
      renderPage();
      fireEvent.keyDown(story(), { key: 'ArrowRight' });
      expectSlide('Learning activities completed', 2);
      fireEvent.keyDown(story(), { key: 'ArrowLeft' });
      expectSlide('Your 2026 in review', 1);
      fireEvent.keyDown(story(), { key: 'End' });
      expectSlide('Your 2026 at a glance', SLIDE_COUNT);
      expect(screen.getByRole('button', { name: 'Next slide' })).toHaveAttribute('aria-disabled', 'true');
      fireEvent.keyDown(window, { key: 'Home' });
      expectSlide('Your 2026 in review', 1);
      // Modified keys are left to the browser.
      fireEvent.keyDown(story(), { key: 'ArrowRight', altKey: true });
      expectSlide('Your 2026 in review', 1);
    });

    it('flips left and right in right-to-left pages', () => {
      document.documentElement.setAttribute('dir', 'rtl');
      renderPage();
      fireEvent.keyDown(story(), { key: 'ArrowLeft' });
      expectSlide('Learning activities completed', 2);
      fireEvent.keyDown(story(), { key: 'ArrowRight' });
      expectSlide('Your 2026 in review', 1);
    });

    it('moves with swipes, but not with vertical drags or holds', () => {
      renderPage();
      const next = screen.getByRole('button', { name: 'Next slide' });
      fireEvent.pointerDown(next, { clientX: 300, clientY: 100 });
      fireEvent.pointerUp(next, { clientX: 100, clientY: 110 });
      expectSlide('Learning activities completed', 2);
      // The click that follows a swipe is not also a tap.
      fireEvent.click(next);
      expectSlide('Learning activities completed', 2);
      fireEvent.pointerDown(next, { clientX: 100, clientY: 100 });
      fireEvent.pointerUp(next, { clientX: 320, clientY: 100 });
      expectSlide('Your 2026 in review', 1);
      fireEvent.pointerDown(next, { clientX: 100, clientY: 100 });
      fireEvent.pointerUp(next, { clientX: 140, clientY: 400 });
      fireEvent.click(next);
      expectSlide('Learning activities completed', 2);
    });

    it('ends on a summary of every stat summary, custom stats included, with the logo and a replay', () => {
      const { container } = renderPage();
      fireEvent.keyDown(story(), { key: 'End' });
      const slide = currentSlide();
      expect(within(slide).getByRole('heading', { level: 2, name: 'Your 2026 at a glance' })).toBeInTheDocument();
      expect(within(slide).getByText('2026')).toBeInTheDocument();
      const items = within(slide).getAllByRole('listitem');
      expect(items.map((item) => item.textContent)).toEqual([
        'Learning activities completed42',
        'Courses you joined3',
        'Speeches given7days',
      ]);
      expect(container.querySelector('.yir-slide--summary')).toHaveClass('yir-slide--light');
      expect(within(slide).getByRole('img', { name: 'My Campus' })).toHaveAttribute('src', '/logo.svg');
      fireEvent.click(within(slide).getByRole('button', { name: 'Watch again' }));
      expectSlide('Your 2026 in review', 1);
    });

    it('stays on the same slide when stats that were pending arrive', () => {
      const { rerender } = renderPage();
      fireEvent.keyDown(story(), { key: 'ArrowRight' });
      fireEvent.keyDown(story(), { key: 'ArrowRight' });
      expect(currentSlide()).toHaveAccessibleName('Courses you joined, slide 3 of 6');
      loaded({
        theme: { animations: 'off' },
        stats: [{
          id: 'first', type: 'number', title: 'New first', data: { value: 1 },
        }, ...review.stats],
      });
      rerender(<IntlProvider locale="en"><YearInReviewPage /></IntlProvider>);
      expect(currentSlide()).toHaveAccessibleName('Courses you joined, slide 4 of 7');
    });
  });

  describe('autoplay', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('moves on after each slide duration and stays on the summary', async () => {
      loaded();
      await renderStarted();
      expectSlide('Your 2026 in review', 1);
      tick(timer.intro * 1000 - 50);
      expectSlide('Your 2026 in review', 1);
      tick(100);
      expectSlide('Learning activities completed', 2);
      tick(timer.number * 1000);
      expectSlide('Courses you joined', 3);
      tick(timer.list * 1000);
      expectSlide('Activity by month', 4);
      tick(timer.bars * 1000);
      expectSlide('Speeches given', 5);
      tick(timer.default * 1000);
      expectSlide('Your 2026 at a glance', SLIDE_COUNT);
      tick(60000);
      expectSlide('Your 2026 at a glance', SLIDE_COUNT);
    });

    it('pauses while the pointer is over the story', async () => {
      loaded();
      await renderStarted();
      fireEvent.pointerEnter(story());
      tick(timer.intro * 3000);
      expectSlide('Your 2026 in review', 1);
      expect(story()).toHaveAttribute('data-playing', 'false');
      fireEvent.pointerLeave(story());
      tick(timer.intro * 1000);
      expectSlide('Learning activities completed', 2);
    });

    it('pauses while pressed and held, and keeps the time already spent', async () => {
      loaded();
      await renderStarted();
      tick(2000);
      const next = screen.getByRole('button', { name: 'Next slide' });
      fireEvent.pointerDown(next, { clientX: 10, clientY: 10 });
      tick(timer.intro * 2000);
      expectSlide('Your 2026 in review', 1);
      fireEvent.pointerUp(next, { clientX: 10, clientY: 10 });
      fireEvent.click(next); // the release of a hold is not a tap
      expectSlide('Your 2026 in review', 1);
      tick(timer.intro * 1000 - 2000 + 10);
      expectSlide('Learning activities completed', 2);
    });

    it('pauses while it has the keyboard focus', async () => {
      loaded();
      await renderStarted();
      fireEvent.keyDown(window, { key: 'Tab' });
      act(() => screen.getByRole('button', { name: 'Next slide' }).focus());
      tick(timer.intro * 2000);
      expectSlide('Your 2026 in review', 1);
      act(() => screen.getByRole('button', { name: 'Next slide' }).blur());
      tick(timer.intro * 1000);
      expectSlide('Learning activities completed', 2);
    });

    it('stops and starts with the pause button', async () => {
      loaded();
      await renderStarted();
      fireEvent.click(screen.getByRole('button', { name: 'Pause the story' }));
      tick(timer.intro * 3000);
      expectSlide('Your 2026 in review', 1);
      fireEvent.click(screen.getByRole('button', { name: 'Play the story' }));
      tick(timer.intro * 1000);
      expectSlide('Learning activities completed', 2);
    });

    it('announces slides only when the story is not playing by itself', async () => {
      loaded();
      const { container } = await renderStarted();
      const live = container.querySelector('[aria-live]');
      expect(live).toHaveAttribute('aria-live', 'off');
      fireEvent.click(screen.getByRole('button', { name: 'Pause the story' }));
      expect(live).toHaveAttribute('aria-live', 'polite');
      fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
      expect(live).toHaveTextContent('Learning activities completed, slide 2 of 6');
    });

    it.each(['reduced', 'off'])('does not play by itself with %s motion, until asked to', (animations) => {
      loaded({ theme: { animations } });
      const { container } = renderPage();
      expect(container.querySelector('.year-in-review')).toHaveAttribute('data-animations', animations);
      tick(timer.intro * 4000);
      expectSlide('Your 2026 in review', 1);
      // Final numbers only, no counting digits.
      expect(container.querySelector('.yir-count__digits')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Play the story' }));
      tick(timer.intro * 1000);
      expectSlide('Learning activities completed', 2);
    });
  });

  describe('logos and theme', () => {
    it('uses the theme logo when set, on dark and light slides; on the intro always on a plate', () => {
      loaded({ theme: { animations: 'off', logo_url: 'https://cdn.example.com/logo.svg' } });
      renderPage();
      const intro = within(currentSlide()).getByRole('img', { name: 'My Campus' });
      expect(intro).toHaveAttribute('src', 'https://cdn.example.com/logo.svg');
      // A dark theme logo would vanish on the dark intro: the plate keeps it visible.
      expect(intro.parentElement).toHaveClass('yir-logo--plate-light');
      fireEvent.keyDown(story(), { key: 'End' });
      expect(within(currentSlide()).getByRole('img', { name: 'My Campus' }))
        .toHaveAttribute('src', 'https://cdn.example.com/logo.svg');
    });

    it('applies the theme as CSS variables and its hero image to the intro; a dark background makes the summary dark', () => {
      loaded({
        theme: {
          animations: 'off', primary: '#772432', background: '#101010', hero_image_url: '/hero.jpg',
        },
      });
      const { container } = renderPage();
      const root = container.querySelector('.year-in-review');
      expect(root.style.getPropertyValue('--yir-primary')).toBe('#772432');
      expect(root.style.getPropertyValue('--yir-on-primary')).toBe('var(--pgn-color-white)');
      expect(container.querySelector('.yir-slide--intro img.yir-slide__image')).toHaveAttribute('src', '/hero.jpg');
      fireEvent.keyDown(story(), { key: 'End' });
      expect(container.querySelector('.yir-slide--summary')).toHaveClass('yir-slide--dark');
      expect(within(currentSlide()).getByRole('img', { name: 'My Campus' })).toHaveAttribute('src', '/logo-white.svg');
    });
  });

  describe('intro logo with only a white platform logo', () => {
    it('puts it on a dark plate', () => {
      mergeConfig({ LOGO_URL: '', LOGO_WHITE_URL: '/only-white.svg' });
      loaded({ theme: { animations: 'off' } });
      renderPage();
      const logo = within(currentSlide()).getByRole('img', { name: 'My Campus' });
      expect(logo).toHaveAttribute('src', '/only-white.svg');
      expect(logo.parentElement).toHaveClass('yir-logo--hero', 'yir-logo--plate-dark');
    });
  });

  describe('summary confetti', () => {
    const shower = () => currentSlide().querySelector('[data-testid="confetti-shower"]');

    it('showers confetti when the summary opens, and again after "Watch again"', async () => {
      loaded({ theme: {} });
      await renderStarted();
      expect(screen.queryByTestId('confetti-shower')).toBeNull();
      fireEvent.keyDown(story(), { key: 'End' });
      const first = shower();
      expect(first).not.toBeNull();
      expect(first).toHaveAttribute('aria-hidden', 'true');
      expect(first.querySelectorAll('.yir-shower__piece').length).toBe(DEFAULT_ANIMATIONS.confettiShower.pieces);
      fireEvent.click(within(currentSlide()).getByRole('button', { name: 'Watch again' }));
      expectSlide('Your 2026 in review', 1);
      fireEvent.keyDown(story(), { key: 'End' });
      expect(shower()).not.toBeNull();
      expect(shower()).not.toBe(first); // a new shower
    });

    it.each(['reduced', 'off'])('shows no confetti with motion %s', (animations) => {
      loaded({ theme: { animations } });
      renderPage();
      fireEvent.keyDown(story(), { key: 'End' });
      expectSlide('Your 2026 at a glance', SLIDE_COUNT);
      expect(screen.queryByTestId('confetti-shower')).toBeNull();
    });
  });

  describe('layout', () => {
    it('has the Open edX header and footer on a full page', () => {
      loaded({ theme: { animations: 'off' } });
      const { container } = renderPage();
      expect(screen.getByTestId('site-header')).toBeInTheDocument();
      expect(screen.getByTestId('site-footer')).toBeInTheDocument();
      expect(container.querySelector('.year-in-review')).toHaveAttribute('data-embedded', 'false');
      expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
      expect(container.querySelector('.yir-viewport .yir-stage .yir-story')).toBeInTheDocument();
    });

    it('has no header or footer when embedded: only the story', () => {
      isEmbedded.mockReturnValue(true);
      loaded({ theme: { animations: 'off' } });
      const { container } = renderPage();
      expect(screen.queryByTestId('site-header')).toBeNull();
      expect(screen.queryByTestId('site-footer')).toBeNull();
      expect(container.querySelector('.year-in-review')).toHaveClass('year-in-review--embedded');
      expect(container.querySelector('.yir-stage .yir-story')).toBeInTheDocument();
    });
  });

  describe('states', () => {
    it('leaves out empty stats', () => {
      loaded({
        theme: { animations: 'off' },
        stats: [
          review.stats[0],
          {
            id: 'courses_passed', type: 'number', title: 'Courses passed', data: { value: 0 },
          },
          {
            id: 'activity_heatmap', type: 'heatmap', title: 'Calendar', data: { days: {} },
          },
        ],
      });
      const { container } = renderPage();
      expect(container.querySelectorAll('.yir-progress__segment')).toHaveLength(3);
    });

    it('says there is nothing to show when every stat is empty, without a summary', () => {
      loaded({ theme: { animations: 'off' }, stats: [{ id: 'a', type: 'number', data: { value: 0 } }] });
      const { container } = renderPage();
      expect(screen.getByText('No activity to show for 2026 yet.')).toBeInTheDocument();
      expect(container.querySelectorAll('.yir-progress__segment')).toHaveLength(1);
      expect(screen.queryByRole('button', { name: /the story/ })).toBeNull();
    });

    it('shows the pending notice only while polling', () => {
      loaded({ pending: ['library_publishes'], theme: { animations: 'off' } }, true);
      const { unmount } = renderPage();
      expect(screen.getByRole('status')).toHaveTextContent(/still being prepared/);
      unmount();

      loaded({ pending: ['library_publishes'], theme: { animations: 'off' } }, false);
      renderPage();
      expect(screen.queryByText(/still being prepared/)).toBeNull();
    });

    it('does not claim the year is empty while stats are still being computed', () => {
      loaded({ stats: [], pending: ['library_publishes'], theme: { animations: 'off' } }, true);
      renderPage();
      expect(screen.queryByText(/No activity/)).toBeNull();
    });

    it('shows a spinner while loading', () => {
      useYearInReview.mockReturnValue({ status: 'loading', review: null, polling: false });
      renderPage();
      expect(screen.getByText('Gathering your year...')).toBeInTheDocument();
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
