import React from 'react';

import {
  Art, Sparkle, Star,
} from './parts';

// [x, y, rotation, class] of the confetti pieces.
const CONFETTI = [
  [52, 70, 20, 'b'], [96, 150, -30, 'c'], [140, 46, 60, 'y'], [262, 52, -20, 'c'], [318, 120, 35, 'b'],
  [356, 58, -50, 'y'], [70, 236, 45, 'y'], [340, 230, -15, 'c'], [116, 300, 10, 'b'], [296, 306, 70, 'y'],
  [30, 160, -60, 'a'], [374, 170, 25, 'a'],
];

/** Summary: a celebration, with streamers, confetti and a star. */
const Celebration = () => (
  <Art>
    <circle className="s" cx="200" cy="190" r="120" />
    <path className="kc n" strokeWidth="7" d="M20 110c40-30 70 20 110-6s60-46 96-20" />
    <path className="kb n" strokeWidth="7" d="M380 96c-36-22-70 26-104 4s-50-40-84-18" />
    <path className="ky n" strokeWidth="6" d="M30 300c34 20 64-24 100-2s58 34 92 8" />
    {CONFETTI.map(([x, y, angle, className]) => (
      <rect key={`${x}-${y}`} className={className} x={x - 6} y={y - 3} width="12" height="6" rx="2" transform={`rotate(${angle} ${x} ${y})`} />
    ))}
    <circle className="b" cx="200" cy="196" r="66" />
    <circle className="kp n" strokeWidth="4" cx="200" cy="196" r="54" opacity=".5" />
    <Star x={200} y={198} r={40} className="y" />
    <Sparkle x={120} y={96} r={12} className="y" />
    <Sparkle x={292} y={176} r={9} className="c" />
    <Sparkle x={250} y={300} r={8} className="b" />
  </Art>
);

export default Celebration;
