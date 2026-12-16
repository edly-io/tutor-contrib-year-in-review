import React from 'react';

import {
  Art, Halo, Shadow, Sparkle, Star,
} from './parts';

const leaves = [0, 1, 2, 3];

/** Courses passed: a trophy between laurels. */
const Trophy = () => (
  <Art>
    <Halo />
    <Shadow cy={318} rx={100} />
    {/* Laurels */}
    {leaves.map((i) => (
      <g key={i}>
        <ellipse className="c" cx={116 + i * 4} cy={250 - i * 34} rx="9" ry="20" transform={`rotate(${-35 + i * 12} ${116 + i * 4} ${250 - i * 34})`} />
        <ellipse className="c" cx={284 - i * 4} cy={250 - i * 34} rx="9" ry="20" transform={`rotate(${35 - i * 12} ${284 - i * 4} ${250 - i * 34})`} />
      </g>
    ))}
    {/* Handles */}
    <path className="ky n" strokeWidth="11" d="M146 110h-22c0 36 14 54 38 58M254 110h22c0 36-14 54-38 58" />
    {/* Cup */}
    <path className="y" d="M142 86h116v44c0 46-26 78-58 84-32-6-58-38-58-84z" />
    <path className="w" opacity=".35" d="M156 98h14v38c0 26 8 44 20 56-22-6-34-30-34-56z" />
    <Star x={200} y={138} r={22} />
    <rect className="y" x="188" y="212" width="24" height="28" />
    <rect className="b" x="158" y="238" width="84" height="18" rx="5" />
    <rect className="a2" x="142" y="256" width="116" height="52" rx="8" />
    <rect className="p" x="168" y="274" width="64" height="16" rx="4" opacity=".85" />
    <Sparkle x={96} y={92} r={11} />
    <Sparkle x={310} y={70} r={9} className="y" />
    <Sparkle x={318} y={178} r={6} className="b2" />
  </Art>
);

export default Trophy;
