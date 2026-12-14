import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';

import { useAnimation } from './AnimationProvider';

const TONES = 5; // .yir-confetti__piece--0..4, colored from the theme tokens

/** Small deterministic pseudo-random numbers, so a card always bursts the same way. */
function random(seed) {
  let state = 0;
  for (let i = 0; i < seed.length; i += 1) { state = (state * 31 + seed.charCodeAt(i)) % 2147483647; }
  return () => {
    state = (state * 48271 + 11) % 2147483647;
    return state / 2147483647;
  };
}

export function makeParticles(count, spread, seed) {
  const next = random(String(seed));
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (next() - 0.5) * Math.PI * 1.4; // mostly upwards
    const distance = spread * (0.45 + next() * 0.55);
    return {
      key: index,
      x: Math.round(Math.cos(angle) * distance),
      y: Math.round(Math.sin(angle) * distance),
      rotate: Math.round((next() - 0.5) * 720),
      delay: next() * 0.2,
      tone: index % TONES,
      round: next() > 0.6,
    };
  });
}

/**
 * A one-off confetti burst when its card scrolls into view (full motion only). Decorative:
 * `aria-hidden`, does not take pointer events, absolutely positioned (no layout shift).
 */
const Confetti = ({ seed = 'year-in-review' }) => {
  const motion = useAnimation('confetti');
  const { particles: count = 18, spread = 120 } = motion.options;
  const particles = useMemo(() => makeParticles(count, spread, seed), [count, spread, seed]);

  if (!motion.enabled || motion.level !== 'full') { return null; }
  return (
    <m.span
      className="yir-confetti"
      aria-hidden="true"
      data-testid="confetti"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.6 }}
    >
      {particles.map((particle) => (
        <m.span
          key={particle.key}
          className={`yir-confetti__piece yir-confetti__piece--${particle.tone}${particle.round ? ' yir-confetti__piece--round' : ''}`}
          variants={motion.variants}
          custom={particle}
        />
      ))}
    </m.span>
  );
};

Confetti.propTypes = {
  /** Anything stable (e.g. the stat id): the same seed gives the same burst. */
  seed: PropTypes.string,
};

export default Confetti;
