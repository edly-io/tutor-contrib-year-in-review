import React, {
  useEffect, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { animate, useInView } from 'framer-motion';

import { useAnimation } from './AnimationProvider';

const EASE_OUT = [0.16, 1, 0.3, 1];

/**
 * A number that counts up to `value` the first time it is in view (full motion only), after the
 * entry's `delay` and for its `duration` (seconds).
 *
 * Screen readers and the layout only ever see the final value: while counting, the final value
 * stays in the flow with transparent text (it sizes the box and is what assistive tech reads) and
 * the moving digits are drawn over it, `aria-hidden`. Once done, only the final value remains.
 */
const CountUp = ({
  value, from = 0, format = String, animation = 'number', className = '',
}) => {
  const motion = useAnimation(animation);
  const boxRef = useRef(null);
  const digitsRef = useRef(null);
  const inView = useInView(boxRef, { once: true, amount: 0.6 });
  const counts = motion.enabled && motion.level === 'full' && Number.isFinite(value) && value !== from;
  const [done, setDone] = useState(!counts);
  const show = (number) => format(Number.isInteger(value) ? Math.round(number) : Math.round(number * 10) / 10);

  useEffect(() => {
    if (!counts || done || !inView) { return undefined; }
    const controls = animate(from, value, {
      duration: motion.options.duration ?? 1.6,
      delay: motion.options.delay ?? 0,
      ease: EASE_OUT,
      onUpdate: (latest) => {
        if (digitsRef.current) { digitsRef.current.textContent = show(latest); }
      },
      onComplete: () => setDone(true),
    });
    return () => controls.stop();
  }, [counts, done, inView]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!counts || done) {
    return <span ref={boxRef} className={className}>{format(value)}</span>;
  }
  return (
    <span ref={boxRef} className={`yir-count ${className}`.trim()}>
      <span className="yir-count__final">{format(value)}</span>
      <span ref={digitsRef} className="yir-count__digits" aria-hidden="true">{show(from)}</span>
    </span>
  );
};

CountUp.propTypes = {
  value: PropTypes.number.isRequired,
  /** Where counting starts. */
  from: PropTypes.number,
  /** Number -> displayed string (e.g. `intl.formatNumber`). */
  format: PropTypes.func,
  /** Name of the animation entry (its `duration` and `delay` options are used). */
  animation: PropTypes.string,
  className: PropTypes.string,
};

export default CountUp;
