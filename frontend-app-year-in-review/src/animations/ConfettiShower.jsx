import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';

import { useAnimation } from './AnimationProvider';

export const MAX_PIECES = 150;
const TONES = 5; // .yir-shower__piece--0..4, colored from the theme tokens
const SHAPES = ['rect', 'round', 'strip'];

/** Small deterministic pseudo-random numbers, so a shower always looks the same for a seed. */
function random(seed) {
  let state = 7;
  for (let i = 0; i < seed.length; i += 1) { state = (state * 31 + seed.charCodeAt(i)) % 2147483647; }
  return () => {
    state = (state * 48271 + 11) % 2147483647;
    return state / 2147483647;
  };
}

/** The pieces of a shower: where each falls (`x`, % of the width), when, how fast, its sway and spin. */
export function makeShower(count, { duration = 4, spread = 2, seed = 'summary' } = {}) {
  const next = random(String(seed));
  const total = Math.max(0, Math.min(MAX_PIECES, Math.round(Number(count) || 0)));
  return Array.from({ length: total }, (_, index) => ({
    key: index,
    // Spread evenly across the width, jittered, so the whole card is covered.
    x: Math.round(((index + next()) / Math.max(total, 1)) * 1000) / 10,
    delay: Math.round(next() * spread * 100) / 100,
    duration: Math.round(duration * (0.7 + next() * 0.6) * 100) / 100,
    sway: Math.round((next() - 0.5) * 60),
    spin: Math.round((next() - 0.5) * 1080),
    size: Math.round((0.7 + next() * 0.6) * 100) / 100,
    tone: index % TONES,
    shape: SHAPES[Math.floor(next() * SHAPES.length)],
  })).sort((a, b) => a.delay - b.delay);
}

/**
 * Confetti falling from the top across the whole card, once, when it mounts (e.g. each time the
 * summary slide opens). Full motion only: nothing with reduced motion or motion off. Decorative
 * (`aria-hidden`, no pointer events); only transforms move, so it does not touch the layout.
 * Tuned or turned off with the `confettiShower` and `confettiPiece` animation entries.
 */
const ConfettiShower = ({ seed = 'summary' }) => {
  const fall = useAnimation('confettiShower');
  const sway = useAnimation('confettiPiece');
  const { pieces: count = 72, duration = 4, spread = 2 } = fall.options;
  const pieces = useMemo(() => makeShower(count, { duration, spread, seed }), [count, duration, spread, seed]);

  if (!fall.enabled || fall.level !== 'full' || !pieces.length) { return null; }
  return (
    <div className="yir-shower" aria-hidden="true" data-testid="confetti-shower">
      {pieces.map((piece) => (
        <m.span
          key={piece.key}
          className="yir-shower__lane"
          style={{ insetInlineStart: `${piece.x}%`, '--yir-piece-size': piece.size }}
          variants={fall.variants}
          custom={piece}
          initial="hidden"
          animate="visible"
        >
          <m.span
            className={`yir-shower__piece yir-shower__piece--${piece.tone} yir-shower__piece--${piece.shape}`}
            {...(sway.enabled ? {
              variants: sway.variants, custom: piece, initial: 'hidden', animate: 'visible',
            } : {})}
          />
        </m.span>
      ))}
    </div>
  );
};

ConfettiShower.propTypes = {
  /** Anything stable: the same seed gives the same shower. */
  seed: PropTypes.string,
};

export default ConfettiShower;
