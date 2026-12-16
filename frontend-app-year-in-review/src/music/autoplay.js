/**
 * Whether the browser lets the page start the music by itself (autoplay with sound).
 *
 * 1. `navigator.getAutoplayPolicy('mediaelement')` when the browser has it (Firefox): `allowed`
 *    -> yes; `allowed-muted` or `disallowed` -> no.
 * 2. Otherwise `audio.play()` on the music element itself (at volume 0; the story fades it in):
 *    played -> yes; refused with `NotAllowedError` -> no; any other error (the track does not
 *    load...) -> no music; no answer within `AUTOPLAY_TIMEOUT_MS` -> no.
 *
 * Results: `allowed`, `blocked` or `silent` (no music: play the story without it).
 */
import { useEffect, useRef, useState } from 'react';

import { writeSoundPreference } from '.';

export const AUTOPLAY_TIMEOUT_MS = 2000;

const silently = (action) => {
  try { action(); } catch (error) { /* silent */ }
};

/** `allowed` or `blocked` from `navigator.getAutoplayPolicy`, or null when it cannot tell. */
export function autoplayPolicy() {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.getAutoplayPolicy !== 'function') { return null; }
    const policy = navigator.getAutoplayPolicy('mediaelement');
    if (policy === 'allowed') { return 'allowed'; }
    if (policy === 'allowed-muted' || policy === 'disallowed') { return 'blocked'; }
  } catch (error) {
    // Not supported for this type: try playing.
  }
  return null;
}

const resultOfError = (error) => (error && error.name === 'NotAllowedError' ? 'blocked' : 'silent');

/**
 * Checks whether `audio` may play with sound; calls `decide(result)` once. `onLatePlay()` runs when
 * the play succeeds after the timeout already answered `blocked`. Returns a cancel function.
 */
export function checkAutoplay(audio, { decide, onLatePlay = () => {}, timeout = AUTOPLAY_TIMEOUT_MS }) {
  let settled = false;
  let cancelled = false;
  let timer = null;
  const settle = (result) => {
    if (settled || cancelled) { return; }
    settled = true;
    if (timer) { clearTimeout(timer); }
    decide(result);
  };

  const policy = autoplayPolicy();
  if (policy) {
    settle(policy);
    return () => { cancelled = true; };
  }
  if (!audio) {
    settle('silent');
    return () => { cancelled = true; };
  }
  let result;
  try {
    result = audio.play();
  } catch (error) {
    settle(resultOfError(error));
    return () => { cancelled = true; };
  }
  if (!result || typeof result.then !== 'function') {
    settle('allowed');
    return () => { cancelled = true; };
  }
  timer = setTimeout(() => settle('blocked'), timeout);
  result.then(
    () => {
      if (!settled && !cancelled) {
        settle('allowed');
      } else if (!cancelled) {
        onLatePlay();
      }
    },
    (error) => settle(resultOfError(error)),
  );
  return () => {
    cancelled = true;
    if (timer) { clearTimeout(timer); }
  };
}

/**
 * The start of the story with music: `{ phase, silent, pressed, start }`.
 *
 * - `needed` false (no track, sound off): `phase` is `story` at once, no check.
 * - Otherwise `deciding` while `checkAutoplay` runs (and until `audio` exists: `undefined`), then
 *   `story` when the music may play (or there is none: `silent` true), or `gate` when it may not.
 * - `start()` (call it from a click or key handler: the user's gesture lets the music play) plays
 *   `audio`, saves the sound as on and moves to `story` (`pressed` true).
 *
 * Once the story is shown it stays: a later change of `needed` does not bring the gate back.
 */
export function useAutoplayGate({ audio, needed }) {
  const [state, setState] = useState(() => ({
    phase: needed ? 'deciding' : 'story', silent: false, pressed: false,
  }));
  const startedRef = useRef(state.phase === 'story');

  useEffect(() => {
    if (startedRef.current) { return undefined; }
    if (!needed) {
      startedRef.current = true;
      setState({ phase: 'story', silent: false, pressed: false });
      return undefined;
    }
    if (audio === undefined) { return undefined; } // the element comes after the first render
    return checkAutoplay(audio, {
      decide: (result) => {
        if (startedRef.current) { return; }
        if (result === 'blocked') {
          setState({ phase: 'gate', silent: false, pressed: false });
        } else {
          startedRef.current = true;
          setState({ phase: 'story', silent: result === 'silent', pressed: false });
        }
      },
      // Too late: the gate is shown. Stay quiet until the user presses play.
      onLatePlay: () => {
        if (!startedRef.current && audio) { silently(() => audio.pause()); }
      },
    });
  }, [audio, needed]);

  const start = () => {
    startedRef.current = true;
    writeSoundPreference(true);
    if (audio) {
      silently(() => {
        const result = audio.play();
        if (result && typeof result.catch === 'function') { result.catch(() => {}); }
      });
    }
    setState({ phase: 'story', silent: false, pressed: true });
  };

  return { ...state, start };
}
