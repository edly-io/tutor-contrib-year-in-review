/**
 * Building blocks of the built-in illustrations (original artwork, drawn for this app).
 *
 * Every illustration is a 400 x 400 scene, cropped to fill its box (`slice`), with its subject in
 * the middle. Shapes take their colors from CSS classes (see `.yir-art` in `src/index.scss`), which
 * map to the theme and brand variables, so the pictures follow the site's colors:
 *
 *   a / a2 / a3  primary (light, mid, deep tint)   b / b2  accent (and its light tint)
 *   c / y        brand accents A and B             p / w   paper, white
 *   i            ink (dark)                        s / s2  soft light (glows)
 *   t            primary tint on paper             l       leaves (success token)
 *   sh           shadow                            k*      stroke in that color (with `n`: no fill)
 */
import React from 'react';
import PropTypes from 'prop-types';

export const Art = ({ children, className = '' }) => (
  <svg
    className={`yir-art ${className}`.trim()}
    viewBox="0 0 400 400"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);
Art.propTypes = {
  children: PropTypes.node.isRequired,
  /** Extra classes, e.g. `yir-art--scene` for a scene with ambient motion (layers, glow, motes). */
  className: PropTypes.string,
};

/** Four-pointed sparkle centred on (x, y). */
export const Sparkle = ({
  x, y, r = 10, className = 'p',
}) => (
  <path
    className={className}
    transform={`translate(${x} ${y}) scale(${r})`}
    d="M0-1Q.14-.14 1 0Q.14.14 0 1Q-.14.14-1 0Q-.14-.14 0-1Z"
  />
);
Sparkle.propTypes = {
  x: PropTypes.number.isRequired, y: PropTypes.number.isRequired, r: PropTypes.number, className: PropTypes.string,
};

/** Soft concentric glow behind the subject. */
export const Halo = ({ cx = 200, cy = 190, r = 150 }) => (
  <>
    <circle className="s" cx={cx} cy={cy} r={r} />
    <circle className="s" cx={cx} cy={cy} r={r * 0.72} />
  </>
);
Halo.propTypes = { cx: PropTypes.number, cy: PropTypes.number, r: PropTypes.number };

/** Ground shadow. */
export const Shadow = ({
  cx = 200, cy = 330, rx = 120, ry = 12,
}) => <ellipse className="sh" cx={cx} cy={cy} rx={rx} ry={ry} />;
Shadow.propTypes = {
  cx: PropTypes.number, cy: PropTypes.number, rx: PropTypes.number, ry: PropTypes.number,
};

/** Small check mark centred on (x, y), drawn with a stroke class. */
export const Check = ({
  x, y, s = 1, className = 'kp',
}) => (
  <path
    className={`${className} n`}
    strokeWidth={4 / s}
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M-7 0l5 5 9-10"
  />
);
Check.propTypes = {
  x: PropTypes.number.isRequired, y: PropTypes.number.isRequired, s: PropTypes.number, className: PropTypes.string,
};

/** Five-pointed star centred on (x, y) with outer radius r. */
export const Star = ({
  x, y, r = 20, className = 'p',
}) => (
  <path
    className={className}
    transform={`translate(${x} ${y}) scale(${r / 10})`}
    d="M0-10l2.9 6 6.6.9-4.8 4.6 1.2 6.5L0 4.9l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"
  />
);
Star.propTypes = {
  x: PropTypes.number.isRequired, y: PropTypes.number.isRequired, r: PropTypes.number, className: PropTypes.string,
};
