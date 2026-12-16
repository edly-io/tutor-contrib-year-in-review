import React from 'react';

import {
  Art, Halo, Shadow, Sparkle,
} from './parts';

const TICKS = [-80, -40, 0, 40, 80];

/** Any number: a gauge, its needle well up. */
const Gauge = () => (
  <Art>
    <Halo />
    <Shadow cy={300} rx={120} />
    <path className="a3" d="M70 266a130 130 0 0 1 260 0z" />
    <path className="ks2 n" strokeWidth="26" d="M94 262a106 106 0 0 1 212 0" />
    <path className="kb n" strokeWidth="26" d="M94 262a106 106 0 0 1 182-74" />
    {TICKS.map((angle) => (
      <path key={angle} className="kp n" strokeWidth="4" transform={`rotate(${angle} 200 262)`} d="M200 132v14" />
    ))}
    <path className="p" transform="rotate(42 200 262)" d="M194 262l6-104 6 104z" />
    <circle className="i" cx="200" cy="262" r="18" />
    <circle className="b2" cx="200" cy="262" r="7" />
    <rect className="a2" x="132" y="266" width="136" height="20" rx="6" />
    <Sparkle x={86} y={112} r={10} />
    <Sparkle x={320} y={100} r={8} className="y" />
  </Art>
);

export default Gauge;
