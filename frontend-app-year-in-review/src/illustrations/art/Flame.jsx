import React from 'react';

import {
  Art, Halo, Sparkle,
} from './parts';

/** Longest streak: a flame over a run of lit days. */
const Flame = () => (
  <Art>
    <Halo cy={200} />
    <path className="b" d="M200 52c30 48 92 82 84 166-6 62-42 96-84 96s-82-30-86-88c-3-48 28-70 40-112 18 22 18 42 30 54 8-40-2-76 16-116z" />
    <path className="y" d="M202 128c18 34 54 56 48 110-4 38-24 58-50 58s-50-20-52-56c-2-30 18-46 26-72 10 14 12 26 20 34 4-26-2-48 8-74z" />
    <path className="p" d="M202 204c10 20 28 32 24 62-2 18-12 30-26 30s-26-10-26-30c0-16 10-24 14-38 6 8 6 14 10 18 2-14 0-26 4-42z" />
    {/* A week of lit days */}
    {Array.from({ length: 7 }, (_, i) => (
      <rect key={i} className={i < 6 ? 'b' : 's2'} x={102 + i * 29} y="336" width="22" height="22" rx="6" opacity={i < 6 ? 0.55 + i * 0.075 : 1} />
    ))}
    <circle className="y" cx="134" cy="112" r="4" />
    <circle className="y" cx="276" cy="96" r="5" />
    <circle className="b2" cx="290" cy="150" r="3" />
    <Sparkle x={104} y={180} r={9} />
    <Sparkle x={310} y={60} r={8} className="y" />
  </Art>
);

export default Flame;
