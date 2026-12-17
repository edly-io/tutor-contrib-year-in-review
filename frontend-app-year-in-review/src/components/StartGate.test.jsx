import React from 'react';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react';
import { mergeConfig } from '@edx/frontend-platform';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import YearInReviewPage from './YearInReviewPage';
import useYearInReview from '../data/useYearInReview';
import DEFAULT_ANIMATIONS from '../animations/defaults';
import { SOUND_STORAGE_KEY, TRACK_STORAGE_KEY } from '../music';
import { AUTOPLAY_TIMEOUT_MS, checkAutoplay } from '../music/autoplay';

jest.mock('../data/useYearInReview');
jest.mock('../illustrations', () => ({ ...jest.requireActual('../illustrations'), Illustration: () => null }));
jest.mock('../data/embed', () => ({ isEmbedded: jest.fn(() => false) }));
jest.mock('@openedx/frontend-plugin-framework', () => ({
  PluginSlot: ({ children }) => children || null,
}));
jest.mock('@edx/frontend-component-header', () => function SiteHeader() { return null; });
jest.mock('@edx/frontend-component-footer', () => ({ FooterSlot: function SiteFooter() { return null; } }));

// jsdom has no PointerEvent: without it pointer events would carry no coordinates.
if (!window.PointerEvent) { window.PointerEvent = MouseEvent; }

const timer = DEFAULT_ANIMATIONS.storyTimer;
const review = {
  available: true,
  year: 2026,
  pending: [],
  stats: [
    {
      id: 'units_completed', type: 'number', title: 'Learning activities completed', data: { value: 42 },
    },
    {
      id: 'courses_enrolled', type: 'number', title: 'Courses you joined', data: { value: 3 },
    },
  ],
};
const loaded = (theme = {}) => {
  useYearInReview.mockReturnValue({ status: 'loaded', review: { ...review, theme }, polling: false });
};
const renderPage = () => render(<IntlProvider locale="en"><YearInReviewPage /></IntlProvider>);
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });
const tick = (ms) => act(() => { jest.advanceTimersByTime(ms); });

const playButton = () => screen.queryByRole('button', { name: 'Play your 2026 year in review with music' });
const story = () => screen.queryByRole('region', { name: 'Your year in review' });
const currentSlide = () => screen.getByRole('group', { name: /slide \d+ of \d+/ });
const pending = () => screen.queryByTestId('start-pending');
const blocked = () => Object.assign(new Error('blocked'), { name: 'NotAllowedError' });

describe('the start screen (autoplay check)', () => {
  let play;
  let pause;
  let inClick;
  const markClick = () => { inClick = true; };
  const unmarkClick = () => { inClick = false; };

  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
    mergeConfig({ SITE_NAME: 'My Campus', LOGO_URL: '/logo.svg' });
    inClick = false;
    play = jest.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    pause = jest.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    jest.spyOn(window.HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    // Calls made while a click is dispatched (React handles it at its root, before `window`).
    window.addEventListener('click', markClick, true);
    window.addEventListener('click', unmarkClick);
  });
  afterEach(() => {
    window.removeEventListener('click', markClick, true);
    window.removeEventListener('click', unmarkClick);
    delete navigator.getAutoplayPolicy;
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe('with navigator.getAutoplayPolicy', () => {
    it('starts the story with the music when it answers "allowed"', async () => {
      navigator.getAutoplayPolicy = jest.fn(() => 'allowed');
      loaded();
      renderPage();
      await flush();
      expect(navigator.getAutoplayPolicy).toHaveBeenCalledWith('mediaelement');
      expect(playButton()).toBeNull();
      expect(story()).toHaveAttribute('data-playing', 'true');
      expect(play).toHaveBeenCalled(); // by the story itself
      expect(screen.getByRole('button', { name: 'Turn sound off' })).toBeInTheDocument();
    });

    it.each(['disallowed', 'allowed-muted'])('shows the start screen when it answers "%s", without trying to play', async (policy) => {
      navigator.getAutoplayPolicy = jest.fn(() => policy);
      loaded();
      renderPage();
      await flush();
      expect(playButton()).toBeInTheDocument();
      expect(story()).toBeNull();
      expect(play).not.toHaveBeenCalled();
    });

    it('falls back to trying to play when it throws', async () => {
      navigator.getAutoplayPolicy = jest.fn(() => { throw new TypeError('unknown type'); });
      play.mockImplementation(() => Promise.reject(blocked()));
      loaded();
      renderPage();
      await flush();
      expect(play).toHaveBeenCalledTimes(1);
      expect(playButton()).toBeInTheDocument();
    });
  });

  describe('by trying to play the music', () => {
    it('starts the story when play() resolves', async () => {
      loaded();
      renderPage();
      expect(pending()).toBeInTheDocument(); // the intro's background while the browser answers
      expect(story()).toBeNull();
      await flush();
      expect(pending()).toBeNull();
      expect(playButton()).toBeNull();
      expect(story()).toHaveAttribute('data-playing', 'true');
      expect(currentSlide()).toHaveAccessibleName('Your 2026 in review, slide 1 of 4');
    });

    it('shows the start screen when play() is not allowed: logo, title, hint and a focused play button', async () => {
      play.mockImplementationOnce(() => Promise.reject(blocked()));
      loaded();
      const { container } = renderPage();
      await flush();
      const button = playButton();
      expect(button).toBeInTheDocument();
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveFocus();
      expect(button).toHaveAccessibleDescription('Your highlights are ready. Press play to relive them.');
      expect(screen.getByRole('heading', { level: 1, name: 'Your 2026 in review' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Your highlights are ready. Press play to relive them.');
      expect(screen.getByRole('img', { name: 'My Campus' }).parentElement).toHaveClass('yir-logo--hero', 'yir-logo--plate-light');
      expect(container.querySelector('.yir-start .yir-slide--intro')).toHaveAttribute('data-illustration', 'intro');
      // Full motion: pulsing rings and orbiting sparkles.
      expect(container.querySelectorAll('.yir-start__ring')).toHaveLength(DEFAULT_ANIMATIONS.startHalo.rings);
      expect(container.querySelectorAll('.yir-start__sparkle')).toHaveLength(DEFAULT_ANIMATIONS.startSparkle.sparkles);
      expect(container.querySelector('.yir-start__shimmer')).not.toBeNull();
      expect(story()).toBeNull();
    });

    it('shows the start screen when play() does not answer in time, and keeps quiet if it plays later', async () => {
      let resolveLate;
      play.mockImplementationOnce(() => new Promise((resolve) => { resolveLate = resolve; }));
      loaded();
      renderPage();
      await flush();
      tick(AUTOPLAY_TIMEOUT_MS - 1);
      expect(pending()).toBeInTheDocument();
      expect(playButton()).toBeNull();
      tick(1);
      expect(pending()).toBeNull();
      expect(playButton()).toBeInTheDocument();
      resolveLate();
      await flush();
      expect(pause).toHaveBeenCalled();
      expect(playButton()).toBeInTheDocument();
    });

    it('starts the story silently when the music fails for another reason', async () => {
      play.mockImplementationOnce(() => Promise.reject(Object.assign(new Error('gone'), { name: 'NotSupportedError' })));
      loaded();
      renderPage();
      await flush();
      expect(playButton()).toBeNull();
      expect(story()).toHaveAttribute('data-playing', 'true');
      expect(screen.queryByRole('button', { name: /Turn sound/ })).toBeNull();
      expect(play).toHaveBeenCalledTimes(1);
    });
  });

  describe('pressing play', () => {
    it('plays the music within the click and starts the story from its first slide', async () => {
      play.mockImplementationOnce(() => Promise.reject(blocked()));
      window.localStorage.setItem(SOUND_STORAGE_KEY, 'on');
      loaded();
      renderPage();
      await flush();
      // Nothing runs behind the start screen.
      tick(timer.intro * 3000);
      expect(story()).toBeNull();

      const calls = [];
      play.mockImplementation(() => {
        calls.push(inClick);
        return Promise.resolve();
      });
      fireEvent.click(playButton());
      expect(calls[0]).toBe(true); // the user's gesture lets it play
      expect(window.localStorage.getItem(SOUND_STORAGE_KEY)).toBe('on');
      expect(playButton()).toBeNull(); // leaving: hidden from assistive tech, inert
      expect(screen.getByRole('main')).toHaveFocus();
      expect(currentSlide()).toHaveAccessibleName('Your 2026 in review, slide 1 of 4');
      expect(story()).toHaveAttribute('data-playing', 'true');
      await flush();
      expect(screen.getByRole('button', { name: 'Turn sound off' })).toBeInTheDocument();

      // The intro's time starts with the press; the mouse resting where the button was does not
      // pause the story (until it leaves it once).
      fireEvent.pointerEnter(story());
      expect(story()).toHaveAttribute('data-playing', 'true');
      tick(timer.intro * 1000 - 50);
      expect(currentSlide()).toHaveAccessibleName('Your 2026 in review, slide 1 of 4');
      tick(100);
      expect(currentSlide()).toHaveAccessibleName('Learning activities completed, slide 2 of 4');
      fireEvent.pointerLeave(story());
      fireEvent.pointerEnter(story());
      expect(story()).toHaveAttribute('data-playing', 'false');
    });
  });

  describe('the track', () => {
    const sources = () => play.mock.contexts.map((audio) => audio.getAttribute('src'));

    it("checks autoplay with the site's default track", async () => {
      loaded({ music: { default: 'garden-path' } });
      renderPage();
      await flush();
      expect(sources()[0]).toBe('/built-in/garden-path.m4a');
      expect(story()).toHaveAttribute('data-playing', 'true');
    });

    it("plays the user's own pick from the start screen", async () => {
      window.localStorage.setItem(TRACK_STORAGE_KEY, 'small-wins');
      play.mockImplementationOnce(() => Promise.reject(blocked()));
      loaded({ music: { default: 'garden-path' } });
      renderPage();
      await flush();
      fireEvent.click(playButton());
      expect(sources().length).toBeGreaterThan(1);
      expect(new Set(sources())).toEqual(new Set(['/built-in/small-wins.m4a']));
    });

    it('switches to the track chosen in the picker, with the music of the page', async () => {
      loaded();
      renderPage();
      await flush();
      fireEvent.click(screen.getByRole('button', { name: 'Choose the music' }));
      expect(story()).toHaveAttribute('data-playing', 'false');
      fireEvent.click(screen.getByRole('option', { name: 'Next Chapter' }));
      await flush();
      expect(sources().at(-1)).toBe('/built-in/next-chapter.m4a');
      expect(window.localStorage.getItem(TRACK_STORAGE_KEY)).toBe('next-chapter');
      fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });
      expect(story()).toHaveAttribute('data-playing', 'true');
    });

    it('has no picker with music off', () => {
      loaded({ music: { mode: 'off' } });
      renderPage();
      expect(screen.queryByRole('button', { name: 'Choose the music' })).toBeNull();
    });
  });

  describe('when no sound is needed', () => {
    it('does not check with music off: the story starts at once', () => {
      navigator.getAutoplayPolicy = jest.fn(() => 'disallowed');
      loaded({ music: { mode: 'off' } });
      renderPage();
      expect(story()).toHaveAttribute('data-playing', 'true');
      expect(playButton()).toBeNull();
      expect(navigator.getAutoplayPolicy).not.toHaveBeenCalled();
      expect(play).not.toHaveBeenCalled();
    });

    it('does not check when the user turned the sound off', async () => {
      window.localStorage.setItem(SOUND_STORAGE_KEY, 'off');
      play.mockImplementation(() => Promise.reject(blocked()));
      loaded();
      renderPage();
      expect(story()).toHaveAttribute('data-playing', 'true');
      await flush();
      expect(playButton()).toBeNull();
      expect(play).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Turn sound on' })).toBeInTheDocument();
    });
  });

  describe('with reduced motion', () => {
    it('keeps the story waiting for play and the music off, with no start screen', async () => {
      play.mockImplementation(() => Promise.reject(blocked()));
      loaded({ animations: 'reduced' });
      renderPage();
      expect(story()).toHaveAttribute('data-playing', 'false');
      await flush();
      expect(playButton()).toBeNull();
      expect(play).not.toHaveBeenCalled();
    });

    it('shows a still start screen when the user turned the sound on before and autoplay is blocked', async () => {
      window.localStorage.setItem(SOUND_STORAGE_KEY, 'on');
      play.mockImplementationOnce(() => Promise.reject(blocked()));
      loaded({ animations: 'reduced' });
      const { container } = renderPage();
      await flush();
      expect(playButton()).toBeInTheDocument();
      expect(container.querySelector('.yir-start__ring')).toBeNull();
      expect(container.querySelector('.yir-start__shimmer')).toBeNull();
      expect(container.querySelectorAll('.yir-start__sparkle')).toHaveLength(DEFAULT_ANIMATIONS.startSparkle.sparkles);

      fireEvent.click(playButton());
      await flush();
      expect(play).toHaveBeenCalledTimes(3); // the check, the press, the story's fade-in
      expect(currentSlide()).toHaveAccessibleName('Your 2026 in review, slide 1 of 4');
      // As usual with reduced motion, the story waits for its own play button.
      expect(story()).toHaveAttribute('data-playing', 'false');
      expect(screen.getByRole('button', { name: 'Turn sound off' })).toBeInTheDocument();
    });

    it('plays the music by itself when the user turned the sound on before and autoplay is allowed', async () => {
      window.localStorage.setItem(SOUND_STORAGE_KEY, 'on');
      loaded({ animations: 'off' });
      renderPage();
      await flush();
      expect(playButton()).toBeNull();
      expect(story()).toHaveAttribute('data-playing', 'false');
      expect(screen.getByRole('button', { name: 'Turn sound off' })).toBeInTheDocument();
    });
  });
});

describe('checkAutoplay', () => {
  afterEach(() => { delete navigator.getAutoplayPolicy; });

  it('answers at once when play() throws or returns no promise, and without an element', () => {
    const decide = jest.fn();
    checkAutoplay({ play: () => { throw blocked(); } }, { decide });
    checkAutoplay({ play: () => { throw new Error('broken'); } }, { decide });
    checkAutoplay({ play: () => undefined }, { decide });
    checkAutoplay(null, { decide });
    expect(decide.mock.calls).toEqual([['blocked'], ['silent'], ['allowed'], ['silent']]);
  });

  it('does not answer once cancelled', async () => {
    const decide = jest.fn();
    const cancel = checkAutoplay({ play: () => Promise.resolve() }, { decide });
    cancel();
    await Promise.resolve();
    expect(decide).not.toHaveBeenCalled();
  });
});
