/**
 * Soft background music of the story, played with the native HTMLAudioElement.
 *
 * - `trackList(music)`: the tracks of the picker: the built-in ones (`./tracks.js`), then the
 *   theme's `music.tracks` (`{ id, title, url }` or a URL).
 * - `resolveTrack(music)`: the track for this visit: the user's own pick (saved in localStorage,
 *   when it is still in the list) > a random one (mode `random`) > `music.default` > `warm-pages`.
 *   None with mode `off`.
 * - `useMusicChoice(music)`: `{ tracks, track, select(id) }` for the page and the picker.
 * - `useSoundPreference(autoStart)`: the sound on/off state, remembered in localStorage.
 * - `useMusicElement(src)`: the `<audio>` element of a track (for the autoplay check, `./autoplay.js`);
 *   a new `src` fades the previous element out (`SWITCH_FADE_OUT_MS`) before releasing it.
 * - `useBackgroundMusic({ src, audible, audio })`: plays `src` (or the given element) in a loop while
 *   `audible`, with fades (`SWITCH_FADE_IN_MS` for a track the user switched to).
 *
 * Audio never breaks the page: a track that fails to load or play just stays silent.
 */
import {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';

import messages from '../messages';
import BUILT_IN_TRACKS from './tracks';

export { BUILT_IN_TRACKS };
export const MUSIC_MODES = ['on', 'random', 'off'];
// Older values still accepted: `first` plays the first configured track (else the default).
export const MUSIC_MODE_ALIASES = { first: 'on' };
export const DEFAULT_TRACK_ID = 'warm-pages';
export const MUSIC_VOLUME = 0.35;
export const FADE_IN_MS = 2000;
export const FADE_OUT_MS = 600;
// A track the user picks crossfades: the previous one fades out, the new one fades in.
export const SWITCH_FADE_OUT_MS = 400;
export const SWITCH_FADE_IN_MS = 1000;
export const FADE_STEP_MS = 50;
export const SOUND_STORAGE_KEY = 'yir-sound';
export const TRACK_STORAGE_KEY = 'yir-track';
// Events that may start the music when the browser blocked autoplay (the user interacted).
export const INTERACTION_EVENTS = ['pointerdown', 'pointerup', 'keydown', 'touchstart', 'touchend', 'click'];

/** Translated titles of the built-in tracks, by id. */
export const TRACK_TITLE_MESSAGES = {
  'warm-pages': messages.trackWarmPages,
  'sunny-desk': messages.trackSunnyDesk,
  'open-notebook': messages.trackOpenNotebook,
  'garden-path': messages.trackGardenPath,
  'bright-margins': messages.trackBrightMargins,
  'small-wins': messages.trackSmallWins,
  'tea-break': messages.trackTeaBreak,
  'next-chapter': messages.trackNextChapter,
  'kind-words': messages.trackKindWords,
  'easy-steps': messages.trackEasySteps,
  'golden-hour': messages.trackGoldenHour,
};

const isTrackUrl = (value) => typeof value === 'string' && /^(https:\/\/\S+|\/(?!\/)\S*)$/.test(value.trim());
const isTrackId = (value) => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(value);

/** The file name of a track URL without its extension: `/static/our-anthem.mp3` -> `our-anthem`. */
const fileName = (url) => {
  let path = url.split(/[?#]/)[0].replace(/\/+$/, '');
  try { path = decodeURIComponent(path); } catch (error) { /* keep it encoded */ }
  const name = path.slice(path.lastIndexOf('/') + 1);
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
};
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'track';
const titleOf = (name) => name.replace(/[-_\s]+/g, ' ').trim().split(' ').filter(Boolean)
  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  .join(' ') || 'Music';

/** `on`, `random` or `off` (`on` for a missing or unknown mode; `first` is `on`). */
export function musicMode(music) {
  const mode = music && music.mode;
  if (MUSIC_MODES.includes(mode)) { return mode; }
  return MUSIC_MODE_ALIASES[mode] || 'on';
}

/** The theme's (valid) tracks as `{ id, title, url, configured: true }`, ids made unique. */
export function configuredTracks(music, builtIn = BUILT_IN_TRACKS) {
  if (!music || !Array.isArray(music.tracks)) { return []; }
  const taken = new Set(builtIn.map((track) => track.id));
  const tracks = [];
  music.tracks.forEach((value) => {
    const track = typeof value === 'string' ? { url: value } : value;
    if (!track || typeof track !== 'object' || !isTrackUrl(track.url)) { return; }
    const url = track.url.trim();
    const name = fileName(url);
    let { id } = track;
    if (id === undefined || id === null) {
      const base = slug(name);
      id = base;
      for (let n = 2; taken.has(id); n += 1) { id = `${base}-${n}`; }
    } else if (!isTrackId(id) || taken.has(id)) {
      return;
    }
    taken.add(id);
    const title = typeof track.title === 'string' && track.title.trim() ? track.title.trim() : titleOf(name);
    tracks.push({
      id, title, url, configured: true,
    });
  });
  return tracks;
}

/** The tracks of the picker: the built-in ones, then the theme's. None with mode `off`. */
export function trackList(music, builtIn = BUILT_IN_TRACKS) {
  if (musicMode(music) === 'off') { return []; }
  return [...builtIn, ...configuredTracks(music, builtIn)];
}

/** The id saved by the picker, or null. */
export function readTrackPick() {
  try {
    return window.localStorage.getItem(TRACK_STORAGE_KEY) || null;
  } catch (error) {
    return null;
  }
}

export function writeTrackPick(id) {
  try {
    window.localStorage.setItem(TRACK_STORAGE_KEY, id);
  } catch (error) {
    // Private mode or storage disabled: the pick lasts for this visit only.
  }
}

/**
 * The track to play (`{ id, title, url }`), or null (mode `off`, or no track at all): the user's
 * pick when it is still in the list > a random track (mode `random`) > `music.default` (with the
 * old mode `first` and no default: the first configured track) > `warm-pages` > the first track.
 */
export function resolveTrack(music, {
  builtIn = BUILT_IN_TRACKS, random = Math.random, pick = readTrackPick(),
} = {}) {
  const tracks = trackList(music, builtIn);
  if (tracks.length === 0) { return null; }
  const byId = (id) => (id ? tracks.find((track) => track.id === id) : undefined);
  const picked = byId(pick);
  if (picked) { return picked; }
  if (musicMode(music) === 'random') {
    return tracks[Math.min(tracks.length - 1, Math.floor(random() * tracks.length))];
  }
  const configuredDefault = byId(music && typeof music.default === 'string' ? music.default.trim() : null);
  if (configuredDefault) { return configuredDefault; }
  if (music && music.mode === 'first') {
    const first = tracks.find((track) => track.configured);
    if (first) { return first; }
  }
  return byId(DEFAULT_TRACK_ID) || tracks[0];
}

/** The URL of the track to play (see `resolveTrack`), or null. */
export function pickTrack(music, options = {}) {
  const track = resolveTrack(music, options);
  return track ? track.url : null;
}

/** The title to show for `track`: the translated title of a built-in track, else its own. */
export function trackTitle(intl, track) {
  if (!track) { return ''; }
  const message = !track.configured && TRACK_TITLE_MESSAGES[track.id];
  return message ? intl.formatMessage(message) : track.title;
}

/**
 * `{ tracks, track, select(id) }`: the tracks of the picker and the one playing, resolved once per
 * visit (a new review object with the same `music` keeps it); `select` switches to another track
 * and saves the pick.
 */
export function useMusicChoice(music) {
  const setting = JSON.stringify(music ?? null);
  const tracks = useMemo(() => trackList(JSON.parse(setting)), [setting]);
  const initial = useMemo(() => resolveTrack(JSON.parse(setting)), [setting]);
  const [selected, setSelected] = useState(null);
  const track = (selected && tracks.find((item) => item.id === selected)) || initial;
  const select = useCallback((id) => {
    if (!tracks.some((item) => item.id === id)) { return; }
    writeTrackPick(id);
    setSelected(id);
  }, [tracks]);
  return { tracks, track, select };
}

/** `'on'`, `'off'` or null: the choice saved by the sound button. */
export function readSoundPreference() {
  try {
    const value = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return value === 'on' || value === 'off' ? value : null;
  } catch (error) {
    return null;
  }
}

export function writeSoundPreference(on) {
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, on ? 'on' : 'off');
  } catch (error) {
    // Private mode or storage disabled: the choice lasts for this visit only.
  }
}

/**
 * Whether the sound starts on: with `autoStart` (full motion) unless the user turned it off before;
 * without it (reduced motion) only when the user turned it on before.
 */
export function soundStartsOn(autoStart, preference = readSoundPreference()) {
  return autoStart ? preference !== 'off' : preference === 'on';
}

/**
 * `[soundOn, toggleSound, setSound(on)]`, starting as `soundStartsOn(autoStart)`; the user's choice
 * is saved.
 */
export function useSoundPreference(autoStart) {
  const initial = () => soundStartsOn(autoStart);
  const [soundOn, setSoundOn] = useState(initial);
  const toggled = useRef(false);
  useEffect(() => {
    if (!toggled.current) { setSoundOn(initial()); }
  }, [autoStart]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleSound = useCallback(() => {
    toggled.current = true;
    setSoundOn((value) => {
      writeSoundPreference(!value);
      return !value;
    });
  }, []);
  const setSound = useCallback((on) => {
    toggled.current = true;
    writeSoundPreference(on);
    setSoundOn(on);
  }, []);
  return [soundOn, toggleSound, setSound];
}

const setVolume = (audio, volume) => {
  try {
    audio.volume = Math.min(1, Math.max(0, volume)); // eslint-disable-line no-param-reassign
  } catch (error) {
    // Some browsers (iOS) do not let pages change the volume.
  }
};

const silently = (action) => {
  try { action(); } catch (error) { /* silent */ }
};

/** A looping, preloaded `<audio>` element for `src`, at volume 0; null when audio is unavailable. */
export function createMusicElement(src) {
  if (!src || typeof window === 'undefined' || typeof window.Audio !== 'function') { return null; }
  try {
    const audio = new window.Audio();
    audio.loop = true;
    audio.preload = 'auto';
    setVolume(audio, 0);
    audio.src = src;
    return audio;
  } catch (error) {
    return null;
  }
}

const released = new WeakSet();

/** Stops an element made by `createMusicElement` and lets it free its data. */
export function releaseMusicElement(audio) {
  if (!audio || released.has(audio)) { return; }
  released.add(audio);
  silently(() => {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  });
}

/**
 * Fades `audio` out over `ms`, then releases it (at once when it is silent). Used when the user
 * switches tracks: the previous one fades out while the next one fades in.
 */
export function fadeOutAndRelease(audio, ms = SWITCH_FADE_OUT_MS) {
  if (!audio || released.has(audio)) { return; }
  const from = Number.isFinite(audio.volume) ? audio.volume : 0;
  if (!(from > 0) || ms <= 0) {
    releaseMusicElement(audio);
    return;
  }
  const startedAt = Date.now();
  const timer = setInterval(() => {
    const progress = Math.min(1, (Date.now() - startedAt) / ms);
    if (released.has(audio)) {
      clearInterval(timer);
      return;
    }
    setVolume(audio, from * (1 - progress));
    if (progress >= 1) {
      clearInterval(timer);
      releaseMusicElement(audio);
    }
  }, FADE_STEP_MS);
}

/**
 * The `<audio>` element of `src` (see `createMusicElement`): `undefined` until it is made (after the
 * first render), null without one. When `src` changes, the previous element fades out and is then
 * released (`fadeOutAndRelease`); when the component unmounts it is released at once.
 */
export function useMusicElement(src) {
  const [audio, setAudio] = useState(undefined);
  const current = useRef(null);
  // Declared first, so that on unmount it runs before the cleanup below (which then finds the
  // element released and does nothing).
  useEffect(() => () => releaseMusicElement(current.current), []);
  useEffect(() => {
    const element = createMusicElement(src);
    current.current = element;
    setAudio(element);
    return () => fadeOutAndRelease(element);
  }, [src]);
  return audio;
}

/**
 * Plays `src` in a loop while `audible`: fades in to `MUSIC_VOLUME` over `FADE_IN_MS`, fades out
 * (then pauses) when `audible` turns false, stops when unmounted. When the browser blocks autoplay,
 * the music starts at the user's first interaction with the page.
 *
 * `audio`: an element made by the caller (`useMusicElement`, e.g. already started by the autoplay
 * check) to use instead of making one; the caller releases it. Null: no music.
 *
 * Another track (a new `src` or element) after the first one is a switch made by the user: it fades
 * in over `SWITCH_FADE_IN_MS` while the previous one fades out (see `useMusicElement`).
 */
export function useBackgroundMusic({ src, audible, audio: given = undefined }) {
  const own = useMusicElement(given === undefined ? src : null);
  const audio = (given === undefined ? own : given) || null;
  const audioRef = useRef(audio);
  const audibleRef = useRef(audible);
  const fadeRef = useRef(null);
  const waitRef = useRef(null);
  // The element of a switched-to track, until its first fade in is done (a quicker one).
  const switchedRef = useRef(null);
  const previousRef = useRef(audio);
  if (previousRef.current !== audio) {
    if (previousRef.current && audio) { switchedRef.current = audio; }
    previousRef.current = audio;
  }
  audioRef.current = audio;
  audibleRef.current = audible;

  const stopFade = () => {
    if (fadeRef.current) {
      clearInterval(fadeRef.current);
      fadeRef.current = null;
    }
  };
  const stopWaiting = () => {
    if (waitRef.current) {
      INTERACTION_EVENTS.forEach((type) => document.removeEventListener(type, waitRef.current, true));
      waitRef.current = null;
    }
  };

  // Moves the volume to `target` over `ms` (by elapsed time, so throttled timers catch up).
  const fadeTo = (element, target, ms, done) => {
    stopFade();
    const from = Number.isFinite(element.volume) ? element.volume : 0;
    const startedAt = Date.now();
    const step = () => {
      const progress = ms > 0 ? Math.min(1, (Date.now() - startedAt) / ms) : 1;
      setVolume(element, from + (target - from) * progress);
      if (progress >= 1) {
        stopFade();
        if (done) { done(); }
      }
    };
    fadeRef.current = setInterval(step, FADE_STEP_MS);
    step();
  };

  const start = (element) => {
    if (released.has(element)) { return; } // a track the user just switched away from
    const onPlaying = () => {
      if (audioRef.current !== element) { return; }
      stopWaiting();
      if (audibleRef.current) {
        const quick = switchedRef.current === element;
        fadeTo(element, MUSIC_VOLUME, quick ? SWITCH_FADE_IN_MS : FADE_IN_MS, () => {
          if (switchedRef.current === element) { switchedRef.current = null; }
        });
      } else {
        silently(() => element.pause());
      }
    };
    const onBlocked = (error) => {
      if (audioRef.current !== element || !error || error.name !== 'NotAllowedError' || waitRef.current) { return; }
      // Autoplay blocked: try again at the first interaction (until a play succeeds).
      waitRef.current = () => {
        if (audioRef.current === element && audibleRef.current) { start(element); }
      };
      INTERACTION_EVENTS.forEach((type) => document.addEventListener(type, waitRef.current, true));
    };
    let result;
    try {
      result = element.play();
    } catch (error) {
      onBlocked(error);
      return;
    }
    if (result && typeof result.then === 'function') {
      result.then(onPlaying, onBlocked);
    } else {
      onPlaying();
    }
  };

  useEffect(() => {
    if (!audio) { return undefined; }
    if (audible) {
      stopFade();
      start(audio);
    } else {
      stopWaiting();
      fadeTo(audio, 0, FADE_OUT_MS, () => silently(() => audio.pause()));
    }
    return undefined;
  }, [audible, audio]); // eslint-disable-line react-hooks/exhaustive-deps

  // Another element: stop this one's fades and waits (its owner fades it out and releases it).
  useEffect(() => () => {
    stopFade();
    stopWaiting();
  }, [audio]);
  // Unmounted: silence a given element (the caller releases it).
  useEffect(() => () => {
    if (audioRef.current && given !== undefined) { silently(() => audioRef.current.pause()); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
