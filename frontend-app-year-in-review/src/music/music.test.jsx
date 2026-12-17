import React from 'react';
import PropTypes from 'prop-types';
import {
  act, fireEvent, render, screen, within,
} from '@testing-library/react';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { LazyMotion, domAnimation } from 'framer-motion';

import { AnimationProvider } from '../animations';
import { buildSlides } from '../data/slides';
import Story from '../story/Story';
import {
  BUILT_IN_TRACKS, FADE_IN_MS, FADE_OUT_MS, MUSIC_VOLUME, SOUND_STORAGE_KEY, SWITCH_FADE_IN_MS,
  SWITCH_FADE_OUT_MS, TRACK_STORAGE_KEY, pickTrack, resolveTrack, trackList, useMusicChoice,
} from '.';

jest.mock('@openedx/frontend-plugin-framework', () => ({
  // Render the slot's default content, as when no plugin is configured.
  PluginSlot: ({ children }) => children || null,
}));
jest.mock('@edx/frontend-component-header', () => function SiteHeader() { return null; });
jest.mock('@edx/frontend-component-footer', () => ({ FooterSlot: function SiteFooter() { return null; } }));

const BUILT_IN = '/built-in/warm-pages.m4a'; // src/music/__mocks__/tracks.js
const BUILT_IN_IDS = [
  'warm-pages', 'sunny-desk', 'open-notebook', 'garden-path', 'bright-margins', 'small-wins', 'tea-break',
  'next-chapter', 'kind-words', 'easy-steps', 'golden-hour',
];
const ids = (tracks) => tracks.map((track) => track.id);

describe('the music catalog', () => {
  it('lists the built-in tracks in order, warm-pages first', () => {
    expect(ids(BUILT_IN_TRACKS)).toEqual(BUILT_IN_IDS);
    expect(BUILT_IN_TRACKS[0]).toEqual({ id: 'warm-pages', title: 'Warm Pages', url: BUILT_IN });
    expect(ids(trackList(undefined))).toEqual(BUILT_IN_IDS);
  });

  it('adds the configured tracks after the built-in ones, from URLs or objects', () => {
    const music = {
      tracks: [
        'https://cdn.example.com/music/Our%20Anthem.mp3?v=2',
        { id: 'club', title: ' Club song ', url: '/static/club.ogg' },
        '/static/warm-pages.m4a', // the name of a built-in track: another id
      ],
    };
    const tracks = trackList(music);
    expect(ids(tracks)).toEqual([...BUILT_IN_IDS, 'our-anthem', 'club', 'warm-pages-2']);
    expect(tracks.slice(-3)).toEqual([
      {
        id: 'our-anthem', title: 'Our Anthem', url: 'https://cdn.example.com/music/Our%20Anthem.mp3?v=2', configured: true,
      },
      {
        id: 'club', title: 'Club song', url: '/static/club.ogg', configured: true,
      },
      {
        id: 'warm-pages-2', title: 'Warm Pages', url: '/static/warm-pages.m4a', configured: true,
      },
    ]);
  });

  it('ignores invalid tracks, and lists none with mode "off"', () => {
    const music = {
      tracks: [
        'http://insecure.example.com/a.mp3', '//cdn.example.com/b.mp3', 'data:audio/mp3,x', 4, ' /ok.m4a ',
        { title: 'No URL' }, { id: 'tea-break', url: '/static/x.mp3' }, { id: 'bad id', url: '/static/y.mp3' },
      ],
    };
    expect(ids(trackList(music))).toEqual([...BUILT_IN_IDS, 'ok']);
    expect(ids(trackList({ tracks: 'not-a-list' }))).toEqual(BUILT_IN_IDS);
    expect(trackList({ mode: 'off', tracks: ['/static/mine.mp3'] })).toEqual([]);
  });
});

describe('resolveTrack', () => {
  const resolve = (music, options = {}) => resolveTrack(music, { pick: null, ...options })?.id ?? null;

  it('plays warm-pages by default', () => {
    expect(resolve(undefined)).toBe('warm-pages');
    expect(resolve({ mode: 'on' })).toBe('warm-pages');
    expect(resolve({ mode: 'loud' })).toBe('warm-pages');
    expect(pickTrack(undefined, { pick: null })).toBe(BUILT_IN);
  });

  it('plays the configured default: a built-in or a configured track; unknown ids are ignored', () => {
    expect(resolve({ default: 'garden-path' })).toBe('garden-path');
    expect(resolve({ default: 'mine', tracks: ['/static/mine.mp3'] })).toBe('mine');
    expect(resolve({ default: 'no-such-track' })).toBe('warm-pages');
  });

  it('keeps the old mode "first": the first configured track, unless a default is set', () => {
    expect(resolve({ mode: 'first', tracks: ['/static/mine.mp3'] })).toBe('mine');
    expect(resolve({ mode: 'first' })).toBe('warm-pages');
    expect(resolve({ mode: 'first', default: 'tea-break', tracks: ['/static/mine.mp3'] })).toBe('tea-break');
  });

  it('picks at random with mode "random", among the built-in and configured tracks', () => {
    const music = { mode: 'random', default: 'garden-path', tracks: ['/static/mine.mp3'] };
    expect(resolve(music, { random: () => 0 })).toBe('warm-pages');
    expect(resolve(music, { random: () => 0.5 })).toBe('tea-break');
    expect(resolve(music, { random: () => 0.999 })).toBe('mine');
  });

  it("prefers the user's pick, while it is still in the list", () => {
    expect(resolve({ default: 'garden-path' }, { pick: 'kind-words' })).toBe('kind-words');
    expect(resolve({ mode: 'random' }, { pick: 'kind-words', random: () => 0 })).toBe('kind-words');
    expect(resolve({ tracks: ['/static/mine.mp3'] }, { pick: 'mine' })).toBe('mine');
    // A stale pick (a configured track that was removed) is ignored.
    expect(resolve({ default: 'garden-path' }, { pick: 'mine' })).toBe('garden-path');
    expect(resolve({ mode: 'off' }, { pick: 'kind-words' })).toBeNull();
  });

  it('reads the pick saved in localStorage', () => {
    window.localStorage.setItem(TRACK_STORAGE_KEY, 'small-wins');
    expect(resolveTrack({ default: 'garden-path' }).id).toBe('small-wins');
    window.localStorage.clear();
    expect(resolveTrack({ default: 'garden-path' }).id).toBe('garden-path');
  });

  it('has no track with mode "off" or no track at all', () => {
    expect(resolve({ mode: 'off' })).toBeNull();
    expect(resolveTrack(undefined, { builtIn: [], pick: null })).toBeNull();
  });
});

describe('the story music', () => {
  const stats = [{ id: 'a', type: 'number', title: 'A' }, { id: 'b', type: 'number', title: 'B' }];
  const slides = buildSlides(stats);
  let play;
  let pause;
  let audios;

  const renderStory = ({ level = undefined, music = '/music.m4a' } = {}) => render(
    <IntlProvider locale="en">
      <LazyMotion features={domAnimation}>
        <AnimationProvider level={level}>
          <Story
            slides={slides}
            slideTitle={(slide) => slide.stat?.title || slide.kind}
            renderSlide={(slide) => <p>{slide.stat?.title || slide.kind}</p>}
            music={music}
          />
        </AnimationProvider>
      </LazyMotion>
    </IntlProvider>,
  );
  const audio = () => audios[audios.length - 1];
  const flush = () => act(async () => { await Promise.resolve(); });
  const advance = (ms) => act(() => { jest.advanceTimersByTime(ms); });
  const setHidden = (value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
  };

  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
    audios = [];
    play = jest.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(function playMock() {
      audios.push(this);
      return Promise.resolve();
    });
    pause = jest.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    jest.spyOn(window.HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    delete document.hidden;
  });

  it('starts on load in a loop and fades in to a low volume', async () => {
    renderStory();
    await flush();
    expect(play).toHaveBeenCalledTimes(1);
    expect(audio().loop).toBe(true);
    expect(audio().src).toContain('/music.m4a');
    advance(FADE_IN_MS / 2);
    expect(audio().volume).toBeGreaterThan(0);
    expect(audio().volume).toBeLessThan(MUSIC_VOLUME);
    advance(FADE_IN_MS);
    expect(audio().volume).toBeCloseTo(MUSIC_VOLUME);
    expect(screen.getByRole('button', { name: 'Turn sound off' })).toBeInTheDocument();
  });

  it('starts at the first interaction when the browser blocks autoplay', async () => {
    const blocked = Object.assign(new Error('blocked'), { name: 'NotAllowedError' });
    play.mockImplementationOnce(function blockedPlay() {
      audios.push(this);
      return Promise.reject(blocked);
    });
    renderStory();
    await flush();
    advance(FADE_IN_MS);
    expect(audio().volume).toBe(0);
    fireEvent.pointerDown(document.body);
    await flush();
    expect(play).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(document.body, { key: 'a' });
    await flush();
    expect(play).toHaveBeenCalledTimes(2); // listeners removed once it played
    advance(FADE_IN_MS);
    expect(audio().volume).toBeCloseTo(MUSIC_VOLUME);
  });

  it('mutes with the sound button, remembers it and stays muted on the next visit', async () => {
    const { unmount } = renderStory();
    await flush();
    advance(FADE_IN_MS);
    fireEvent.click(screen.getByRole('button', { name: 'Turn sound off' }));
    expect(window.localStorage.getItem(SOUND_STORAGE_KEY)).toBe('off');
    advance(FADE_OUT_MS);
    expect(audio().volume).toBe(0);
    expect(pause).toHaveBeenCalled();
    unmount();

    play.mockClear();
    renderStory();
    await flush();
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }));
    expect(window.localStorage.getItem(SOUND_STORAGE_KEY)).toBe('on');
    await flush();
    expect(play).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Turn sound off' })).toBeInTheDocument();
  });

  it('does not start by itself with reduced motion; the button still turns it on', async () => {
    renderStory({ level: 'reduced' });
    await flush();
    advance(FADE_IN_MS);
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }));
    await flush();
    expect(play).toHaveBeenCalledTimes(1);
    advance(FADE_IN_MS);
    expect(audio().volume).toBeCloseTo(MUSIC_VOLUME);
  });

  it('fades out while the story is paused and fades back in on resume', async () => {
    renderStory();
    await flush();
    advance(FADE_IN_MS);
    fireEvent.click(screen.getByRole('button', { name: 'Pause the story' }));
    advance(FADE_OUT_MS / 2);
    expect(audio().volume).toBeGreaterThan(0);
    expect(pause).not.toHaveBeenCalled();
    advance(FADE_OUT_MS);
    expect(audio().volume).toBe(0);
    expect(pause).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Play the story' }));
    await flush();
    expect(play).toHaveBeenCalledTimes(2);
    advance(FADE_IN_MS);
    expect(audio().volume).toBeCloseTo(MUSIC_VOLUME);
  });

  it('fades out while the story is held, but not for a tap', async () => {
    renderStory();
    await flush();
    advance(FADE_IN_MS);
    const story = screen.getByRole('region', { name: 'Your year in review' });
    fireEvent.pointerDown(story, { clientX: 10, clientY: 10, button: 0 });
    fireEvent.pointerUp(story, { clientX: 10, clientY: 10 });
    advance(FADE_OUT_MS);
    expect(audio().volume).toBeCloseTo(MUSIC_VOLUME);
    fireEvent.pointerDown(story, { clientX: 10, clientY: 10, button: 0 });
    advance(300);
    advance(FADE_OUT_MS);
    expect(audio().volume).toBe(0);
  });

  it('fades out while the page is hidden and stops when unmounted', async () => {
    const { unmount } = renderStory();
    await flush();
    advance(FADE_IN_MS);
    setHidden(true);
    advance(FADE_OUT_MS);
    expect(audio().volume).toBe(0);
    expect(pause).toHaveBeenCalledTimes(1);
    setHidden(false);
    await flush();
    expect(play).toHaveBeenCalledTimes(2);
    unmount();
    expect(pause).toHaveBeenCalledTimes(2);
  });

  it('stays silent without breaking anything when audio fails', async () => {
    play.mockImplementation(() => { throw new Error('not supported'); });
    renderStory();
    await flush();
    const button = screen.getByRole('button', { name: 'Turn sound off' });
    fireEvent.click(button);
    expect(screen.getByRole('button', { name: 'Turn sound on' })).toBeInTheDocument();
    play.mockImplementation(() => Promise.reject(new Error('network')));
    fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }));
    await flush();
    expect(screen.getByRole('button', { name: 'Pause the story' })).toBeInTheDocument();
  });

  it('has no sound button without a track', () => {
    renderStory({ music: null });
    expect(screen.queryByRole('button', { name: /Turn sound/ })).not.toBeInTheDocument();
    expect(play).not.toHaveBeenCalled();
  });
});

describe('the music picker', () => {
  const stats = [{ id: 'a', type: 'number', title: 'A' }, { id: 'b', type: 'number', title: 'B' }];
  const slides = buildSlides(stats);
  let play;
  let audios;

  // Like the page: the track comes from `useMusicChoice`, the picker switches it.
  const Harness = ({ music = undefined }) => {
    const choice = useMusicChoice(music);
    return (
      <Story
        slides={slides}
        slideTitle={(slide) => slide.stat?.title || slide.kind}
        renderSlide={(slide) => <p>{slide.stat?.title || slide.kind}</p>}
        music={choice.track ? choice.track.url : null}
        tracks={choice.tracks}
        trackId={choice.track ? choice.track.id : undefined}
        onSelectTrack={choice.select}
      />
    );
  };
  Harness.propTypes = { music: PropTypes.object }; // eslint-disable-line react/forbid-prop-types

  const renderPicker = ({ level = undefined, music = undefined } = {}) => render(
    <IntlProvider locale="en">
      <LazyMotion features={domAnimation}>
        <AnimationProvider level={level}>
          <Harness music={music} />
        </AnimationProvider>
      </LazyMotion>
    </IntlProvider>,
  );
  const flush = () => act(async () => { await Promise.resolve(); });
  const advance = (ms) => act(() => { jest.advanceTimersByTime(ms); });
  const audio = () => audios[audios.length - 1];
  const story = () => screen.getByRole('region', { name: 'Your year in review' });
  const pickerButton = () => screen.getByRole('button', { name: 'Choose the music' });
  const open = () => fireEvent.click(pickerButton());
  const list = () => screen.getByRole('listbox', { name: 'Background music' });

  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
    audios = [];
    play = jest.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(function playMock() {
      audios.push(this);
      return Promise.resolve();
    });
    jest.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    jest.spyOn(window.HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('lists the tracks, marks the one playing and focuses the list', async () => {
    renderPicker({ music: { tracks: ['/static/our-anthem.mp3'] } });
    await flush();
    expect(pickerButton()).toHaveAttribute('aria-expanded', 'false');
    open();
    const dialog = screen.getByRole('dialog', { name: 'Music' });
    expect(pickerButton()).toHaveAttribute('aria-expanded', 'true');
    expect(pickerButton()).toHaveAttribute('aria-controls', dialog.id);
    const options = within(list()).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'Warm Pages', 'Sunny Desk', 'Open Notebook', 'Garden Path', 'Bright Margins', 'Small Wins', 'Tea Break',
      'Next Chapter', 'Kind Words', 'Easy Steps', 'Golden Hour', 'Our Anthem',
    ]);
    expect(screen.getByRole('option', { name: 'Warm Pages' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'Sunny Desk' })).toHaveAttribute('aria-selected', 'false');
    expect(within(dialog).getByText('Now playing: Warm Pages')).toBeInTheDocument();
    expect(document.activeElement).toBe(list());
    expect(list()).toHaveAttribute('aria-activedescendant', options[0].id);
  });

  it("plays the site's default track", async () => {
    renderPicker({ music: { default: 'garden-path' } });
    await flush();
    expect(audio().src).toContain('/built-in/garden-path.m4a');
    open();
    expect(screen.getByRole('option', { name: 'Garden Path' })).toHaveAttribute('aria-selected', 'true');
  });

  it('crossfades to the chosen track, saves the pick and keeps the picker open', async () => {
    renderPicker();
    await flush();
    advance(FADE_IN_MS);
    const first = audio();
    expect(first.src).toContain('/built-in/warm-pages.m4a');
    expect(first.volume).toBeCloseTo(MUSIC_VOLUME);
    open();
    fireEvent.click(screen.getByRole('option', { name: 'Tea Break' }));
    await flush();
    expect(window.localStorage.getItem(TRACK_STORAGE_KEY)).toBe('tea-break');
    const next = audio();
    expect(next).not.toBe(first);
    expect(next.src).toContain('/built-in/tea-break.m4a');
    advance(SWITCH_FADE_OUT_MS / 2);
    expect(first.volume).toBeGreaterThan(0);
    expect(first.volume).toBeLessThan(MUSIC_VOLUME);
    expect(next.volume).toBeGreaterThan(0);
    advance(SWITCH_FADE_OUT_MS);
    expect(first.volume).toBe(0);
    expect(first.getAttribute('src')).toBeNull(); // released
    advance(SWITCH_FADE_IN_MS - SWITCH_FADE_OUT_MS);
    expect(next.volume).toBeCloseTo(MUSIC_VOLUME);
    expect(screen.getByRole('option', { name: 'Tea Break' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Now playing: Tea Break')).toBeInTheDocument();
  });

  it('remembers the pick on the next visit', async () => {
    const { unmount } = renderPicker({ music: { default: 'garden-path' } });
    await flush();
    open();
    fireEvent.click(screen.getByRole('option', { name: 'Kind Words' }));
    await flush();
    unmount();
    renderPicker({ music: { default: 'garden-path' } });
    await flush();
    expect(audio().src).toContain('/built-in/kind-words.m4a');
  });

  it('works with the keyboard: arrows, Enter, Escape (the focus goes back to the button)', async () => {
    renderPicker({ level: 'off' });
    await flush();
    open();
    const options = within(list()).getAllByRole('option');
    fireEvent.keyDown(list(), { key: 'ArrowDown' });
    fireEvent.keyDown(list(), { key: 'ArrowDown' });
    expect(list()).toHaveAttribute('aria-activedescendant', options[2].id);
    fireEvent.keyDown(list(), { key: 'ArrowUp' });
    expect(list()).toHaveAttribute('aria-activedescendant', options[1].id);
    fireEvent.keyDown(list(), { key: 'End' });
    expect(list()).toHaveAttribute('aria-activedescendant', options[options.length - 1].id);
    fireEvent.keyDown(list(), { key: 'Home' });
    fireEvent.keyDown(list(), { key: 'ArrowDown' });
    // The story's own keys do not move the slides behind the picker.
    fireEvent.keyDown(list(), { key: 'ArrowRight' });
    expect(story()).toHaveAttribute('data-kind', 'intro');
    fireEvent.keyDown(list(), { key: 'Enter' });
    await flush();
    expect(window.localStorage.getItem(TRACK_STORAGE_KEY)).toBe('sunny-desk');
    expect(audio().src).toContain('/built-in/sunny-desk.m4a');
    fireEvent.keyDown(list(), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(pickerButton());
  });

  it('closes with its close button, a press outside, or the music button again', async () => {
    renderPicker({ level: 'off' });
    await flush();
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(pickerButton());
    open();
    // A press on the slide closes it and is not a tap (the story stays on its slide).
    const forward = screen.getByRole('button', { name: 'Next slide' });
    fireEvent.pointerDown(forward, { clientX: 300, clientY: 10, button: 0 });
    fireEvent.pointerUp(forward, { clientX: 300, clientY: 10 });
    fireEvent.click(forward);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(story()).toHaveAttribute('data-kind', 'intro');
    open();
    open();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('pauses the story while it is open and resumes it when closed', async () => {
    renderPicker({ level: 'off' });
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'Play the story' }));
    expect(story()).toHaveAttribute('data-playing', 'true');
    open();
    expect(story()).toHaveAttribute('data-playing', 'false');
    fireEvent.keyDown(list(), { key: 'Escape' });
    expect(story()).toHaveAttribute('data-playing', 'true');
  });

  it('turns the sound on when the user picks a track with the sound off', async () => {
    window.localStorage.setItem(SOUND_STORAGE_KEY, 'off');
    renderPicker();
    await flush();
    expect(play).not.toHaveBeenCalled();
    open();
    fireEvent.click(screen.getByRole('option', { name: 'Golden Hour' }));
    await flush();
    expect(window.localStorage.getItem(SOUND_STORAGE_KEY)).toBe('on');
    expect(play).toHaveBeenCalledTimes(1);
    expect(audio().src).toContain('/built-in/golden-hour.m4a');
    expect(screen.getByRole('button', { name: 'Turn sound off' })).toBeInTheDocument();
    advance(SWITCH_FADE_IN_MS);
    expect(audio().volume).toBeCloseTo(MUSIC_VOLUME);
  });

  it('lets the user hear the tracks while the story was paused', async () => {
    renderPicker();
    await flush();
    advance(FADE_IN_MS);
    fireEvent.click(screen.getByRole('button', { name: 'Pause the story' }));
    advance(FADE_OUT_MS);
    expect(audio().volume).toBe(0);
    open();
    await flush();
    advance(FADE_IN_MS);
    expect(audio().volume).toBeCloseTo(MUSIC_VOLUME);
    fireEvent.keyDown(list(), { key: 'Escape' });
    advance(FADE_OUT_MS);
    expect(audio().volume).toBe(0);
  });

  it('has no picker with mode "off"', () => {
    renderPicker({ music: { mode: 'off' } });
    expect(screen.queryByRole('button', { name: 'Choose the music' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Turn sound/ })).not.toBeInTheDocument();
    expect(play).not.toHaveBeenCalled();
  });
});
