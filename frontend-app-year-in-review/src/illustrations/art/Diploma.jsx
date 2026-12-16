import React from 'react';

import {
  Art, Halo, Shadow, Sparkle, Star,
} from './parts';

/** Certificates earned: a certificate with its seal and ribbons. */
const Diploma = () => (
  <Art>
    <Halo />
    <Shadow cy={300} rx={130} />
    <g transform="rotate(-5 200 180)">
      <rect className="p" x="78" y="92" width="244" height="170" rx="10" />
      <rect className="ka n" strokeWidth="3" x="92" y="106" width="216" height="142" rx="5" />
      <rect className="a2" x="140" y="126" width="120" height="12" rx="6" />
      <rect className="t" x="122" y="152" width="156" height="7" rx="3.5" />
      <rect className="t" x="138" y="166" width="124" height="7" rx="3.5" />
      <rect className="t" x="122" y="180" width="140" height="7" rx="3.5" />
      <path className="ki n" strokeWidth="3" d="M118 226c10-14 16-14 18-2s10 10 16-2 12-8 16 2" />
      <path className="ka n" strokeWidth="2" d="M112 236h80" />
    </g>
    {/* Seal */}
    <path className="b" d="M262 250l-16 62 20-12 12 20 14-60z" />
    <path className="b2" d="M298 250l16 62-20-12-12 20-14-60z" />
    <circle className="b" cx="280" cy="236" r="34" />
    <circle className="b2" cx="280" cy="236" r="24" />
    <Star x={280} y={237} r={16} />
    <Sparkle x={88} y={70} r={10} />
    <Sparkle x={330} y={92} r={8} className="y" />
    <Sparkle x={80} y={292} r={6} className="b2" />
  </Art>
);

export default Diploma;
