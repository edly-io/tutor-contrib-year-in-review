import React from 'react';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { LazyMotion, domAnimation } from 'framer-motion';

import { AnimationProvider } from '../animations';
import { buildSlides } from '../data/slides';
import Story from '../story/Story';
import {
  FADE_IN_MS, FADE_OUT_MS, MUSIC_VOLUME, SOUND_STORAGE_KEY, pickTrack, trackList,
} from '.';

const BUILT_IN = '/built-in/warm-pages.m4a'; // src/music/__mocks__/tracks.js

describe('pickTrack', () => {
  it('picks at random among the configured tracks and the built-in ones by default', () => {
    const music = { tracks: ['https://cdn.example.com/a.mp3', '/static/b.m4a'] };
    expect(trackList(music)).toEqual(['https://cdn.example.com/a.mp3', '/static/b.m4a', BUILT_IN]);
    expect(pickTrack(music, { random: () => 0 })).toBe('https://cdn.example.com/a.mp3');
    expect(pickTrack(music, { random: () => 0.5 })).toBe('/static/b.m4a');
    expect(pickTrack(music, { random: () => 0.99 })).toBe(BUILT_IN);
    expect(pickTrack(undefined, { random: () => 0.7 })).toBe(BUILT_IN);
    expect(pickTrack({ mode: 'random' }, { random: () => 0.2 })).toBe(BUILT_IN);
  });

  it('plays the first track with mode "first", none with mode "off"', () => {
    expect(pickTrack({ mode: 'first', tracks: ['/static/mine.mp3'] })).toBe('/static/mine.mp3');
    expect(pickTrack({ mode: 'first' })).toBe(BUILT_IN);
    expect(pickTrack({ mode: 'off', tracks: ['/static/mine.mp3'] })).toBeNull();
    expect(pickTrack({ mode: 'first' }, { builtIn: [] })).toBeNull();
  });

  it('ignores invalid modes and tracks', () => {
    const music = {
      mode: 'loud',
      tracks: ['http://insecure.example.com/a.mp3', '//cdn.example.com/b.mp3', 'data:audio/mp3,x', 4, ' /ok.m4a '],
    };
    expect(trackList(music)).toEqual(['/ok.m4a', BUILT_IN]);
    expect(pickTrack(music, { random: () => 0 })).toBe('/ok.m4a');
    expect(trackList({ tracks: 'not-a-list' })).toEqual([BUILT_IN]);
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
