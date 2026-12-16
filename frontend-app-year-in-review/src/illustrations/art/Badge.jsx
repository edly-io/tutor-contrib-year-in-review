import React from 'react';
import PropTypes from 'prop-types';

import {
  Art, Halo, Shadow, Sparkle, Star,
} from './parts';

const hexagon = (r) => {
  const points = Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    return `${(Math.cos(angle) * r).toFixed(1)},${(Math.sin(angle) * r).toFixed(1)}`;
  });
  return `M${points.join('L')}Z`;
};

/** A small earned badge: a hexagon with a symbol, tilted. */
const SmallBadge = ({
  x, y, r, tilt, outer, inner, children,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <path className={outer} d={hexagon(r)} />
    <path className={inner} d={hexagon(r * 0.74)} />
    {children}
  </g>
);
SmallBadge.propTypes = {
  x: PropTypes.number.isRequired,
  y: PropTypes.number.isRequired,
  r: PropTypes.number.isRequired,
  tilt: PropTypes.number.isRequired,
  outer: PropTypes.string.isRequired,
  inner: PropTypes.string.isRequired,
  children: PropTypes.node,
};

/** Achievements: a large badge with ribbons among the smaller badges already earned. */
const Badge = () => (
  <Art>
    <Halo cy={176} />
    <Shadow cy={318} rx={110} />
    {/* Ribbons */}
    <path className="b" d="M168 196l-26 112 30-16 18 28 22-110z" />
    <path className="b2" d="M232 196l26 112-30-16-18 28-22-110z" />
    {/* Main badge */}
    <g transform="translate(200 170)">
      <path className="y" d={hexagon(84)} />
      <path className="a3" d={hexagon(66)} />
      <path className="kp n" strokeWidth="3" strokeDasharray="4 8" d={hexagon(56)} />
      <Star x={0} y={-4} r={36} className="y" />
    </g>
    {/* Badges already earned */}
    <SmallBadge x={74} y={102} r={32} tilt={-12} outer="c" inner="a3">
      <path className="kp n" strokeWidth="5" d="M-10 0l7 7 13-14" />
    </SmallBadge>
    <SmallBadge x={330} y={110} r={30} tilt={10} outer="b2" inner="a3">
      <circle className="p" cx="0" cy="0" r="8" />
    </SmallBadge>
    <SmallBadge x={78} y={250} r={26} tilt={8} outer="a" inner="a3">
      <Star x={0} y={0} r={11} />
    </SmallBadge>
    <SmallBadge x={326} y={252} r={28} tilt={-8} outer="y" inner="a3">
      <path className="p" d="M-6-10h12v10l6 10h-24l6-10z" />
    </SmallBadge>
    <Sparkle x={150} y={52} r={10} />
    <Sparkle x={262} y={44} r={8} className="y" />
    <Sparkle x={370} y={190} r={6} className="b2" />
  </Art>
);

export default Badge;
