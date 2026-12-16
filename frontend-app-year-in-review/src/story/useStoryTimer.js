import { useEffect, useRef, useState } from 'react';

/**
 * Calls `onEnd` once `duration` ms of *running* time have passed since `resetKey` last changed.
 * Pausing (`running` false) keeps the time left; a new `resetKey` (another slide, or the same slide
 * visited again) starts over. A `duration` of 0 never ends.
 *
 * Returns whether the timer has run during this `resetKey`, so the progress bar knows whether to
 * show a (possibly paused) countdown or a static segment.
 */
export default function useStoryTimer({
  duration, running, resetKey, onEnd,
}) {
  const remaining = useRef(duration);
  const onEndRef = useRef(onEnd);
  const [startedKey, setStartedKey] = useState(null);
  onEndRef.current = onEnd;

  // Declared before the timer effect: on a new key, the old timer's cleanup runs first, then this
  // resets the time left, then the timer effect starts with the full duration.
  useEffect(() => {
    remaining.current = duration;
  }, [resetKey, duration]);

  useEffect(() => {
    if (!running || !(duration > 0)) { return undefined; }
    setStartedKey(resetKey);
    const startedAt = Date.now();
    const timer = setTimeout(() => {
      remaining.current = 0;
      onEndRef.current();
    }, Math.max(0, remaining.current));
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
    };
  }, [running, resetKey, duration]);

  return duration > 0 && (running || startedKey === resetKey);
}
