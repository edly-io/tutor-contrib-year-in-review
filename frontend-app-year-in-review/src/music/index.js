/**
 * Soft background music of the story, played with the native HTMLAudioElement.
 *
 * - `pickTrack(music)`: the track for this visit from the theme's `music` setting
 *   (`{ mode: 'random' | 'first' | 'off', tracks: [URLs] }`); configured tracks come before the
 *   built-in ones.
 * - `useSoundPreference(autoStart)`: the sound on/off state, remembered in localStorage.
 * - `useBackgroundMusic({ src, audible })`: plays `src` in a loop while `audible`, with fades.
 *
 * Audio never breaks the page: a track that fails to load or play just stays silent.
 */
import {
  useCallback, useEffect, useRef, useState,
} from 'react';

import BUILT_IN_TRACKS from './tracks';

export const MUSIC_MODES = ['random', 'first', 'off'];
export const MUSIC_VOLUME = 0.35;
export const FADE_IN_MS = 2000;
export const FADE_OUT_MS = 600;
export const FADE_STEP_MS = 50;
export const SOUND_STORAGE_KEY = 'yir-sound';
// Events that may start the music when the browser blocked autoplay (the user interacted).
export const INTERACTION_EVENTS = ['pointerdown', 'pointerup', 'keydown', 'touchstart', 'touchend', 'click'];

const isTrackUrl = (value) => typeof value === 'string' && /^(https:\/\/\S+|\/(?!\/)\S*)$/.test(value.trim());

/** The tracks to choose from: the theme's (valid) tracks, then the built-in ones. */
export function trackList(music, builtIn = BUILT_IN_TRACKS) {
  const configured = music && Array.isArray(music.tracks) ? music.tracks.filter(isTrackUrl).map((t) => t.trim()) : [];
  return [...configured, ...builtIn];
}

/** The URL of the track to play, or null (mode `off`, or no track at all). */
export function pickTrack(music, { builtIn = BUILT_IN_TRACKS, random = Math.random } = {}) {
  const mode = music && MUSIC_MODES.includes(music.mode) ? music.mode : 'random';
  const tracks = trackList(music, builtIn);
  if (mode === 'off' || tracks.length === 0) { return null; }
  if (mode === 'first') { return tracks[0]; }
  return tracks[Math.min(tracks.length - 1, Math.floor(random() * tracks.length))];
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
 * `[soundOn, toggleSound]`. Sound starts on when `autoStart` (no reduced motion) and the user did
 * not turn it off before; the button's choice is saved. With reduced motion it starts off.
 */
export function useSoundPreference(autoStart) {
  const initial = () => autoStart && readSoundPreference() !== 'off';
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
  return [soundOn, toggleSound];
}

const setVolume = (audio, volume) => {
  try {
    audio.volume = Math.min(1, Math.max(0, volume)); // eslint-disable-line no-param-reassign
  } catch (error) {
    // Some browsers (iOS) do not let pages change the volume.
  }
};

/**
 * Plays `src` in a loop while `audible`: fades in to `MUSIC_VOLUME` over `FADE_IN_MS`, fades out
 * (then pauses) when `audible` turns false, stops when unmounted. When the browser blocks autoplay,
 * the music starts at the user's first interaction with the page.
 */
export function useBackgroundMusic({ src, audible }) {
  const audioRef = useRef(null);
  const audibleRef = useRef(audible);
  const fadeRef = useRef(null);
  const waitRef = useRef(null);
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
  const fadeTo = (audio, target, ms, done) => {
    stopFade();
    const from = Number.isFinite(audio.volume) ? audio.volume : 0;
    const startedAt = Date.now();
    const step = () => {
      const progress = ms > 0 ? Math.min(1, (Date.now() - startedAt) / ms) : 1;
      setVolume(audio, from + (target - from) * progress);
      if (progress >= 1) {
        stopFade();
        if (done) { done(); }
      }
    };
    fadeRef.current = setInterval(step, FADE_STEP_MS);
    step();
  };

  const start = (audio) => {
    const onPlaying = () => {
      if (audioRef.current !== audio) { return; }
      stopWaiting();
      if (audibleRef.current) {
        fadeTo(audio, MUSIC_VOLUME, FADE_IN_MS);
      } else {
        try { audio.pause(); } catch (error) { /* silent */ }
      }
    };
    const onBlocked = (error) => {
      if (audioRef.current !== audio || !error || error.name !== 'NotAllowedError' || waitRef.current) { return; }
      // Autoplay blocked: try again at the first interaction (until a play succeeds).
      waitRef.current = () => {
        if (audioRef.current === audio && audibleRef.current) { start(audio); }
      };
      INTERACTION_EVENTS.forEach((type) => document.addEventListener(type, waitRef.current, true));
    };
    let result;
    try {
      result = audio.play();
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
    if (!src || typeof window === 'undefined' || typeof window.Audio !== 'function') { return undefined; }
    let audio;
    try {
      audio = new window.Audio();
      audio.loop = true;
      audio.preload = 'auto';
      setVolume(audio, 0);
      audio.src = src;
    } catch (error) {
      return undefined;
    }
    audioRef.current = audio;
    return () => {
      stopFade();
      stopWaiting();
      audioRef.current = null;
      try {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      } catch (error) {
        // silent
      }
    };
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) { return; }
    if (audible) {
      stopFade();
      start(audio);
    } else {
      stopWaiting();
      fadeTo(audio, 0, FADE_OUT_MS, () => {
        try { audio.pause(); } catch (error) { /* silent */ }
      });
    }
  }, [audible, src]); // eslint-disable-line react-hooks/exhaustive-deps
}
