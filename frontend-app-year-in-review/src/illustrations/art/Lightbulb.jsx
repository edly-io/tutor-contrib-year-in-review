import React from 'react';

import {
  Art, Halo, Shadow, Sparkle,
} from './parts';

const RAYS = [-60, -30, 0, 30, 60];

/** Fallback for any other stat: a bright idea. */
const Lightbulb = () => (
  <Art>
    <Halo cy={170} />
    <Shadow cy={322} rx={70} />
    {RAYS.map((angle) => (
      <path key={angle} className="ky n" strokeWidth="8" transform={`rotate(${angle} 200 160)`} d="M200 52v-22" />
    ))}
    <path className="y" d="M200 74c-50 0-86 38-86 84 0 32 16 54 36 72 10 9 14 20 14 32h72c0-12 4-23 14-32 20-18 36-40 36-72 0-46-36-84-86-84z" />
    <path className="w" opacity=".4" d="M150 132c8-22 26-34 46-36-18 10-30 24-34 46z" />
    <path className="kb n" strokeWidth="6" d="M178 254v-52l22 22 22-22v52" />
    <rect className="a2" x="162" y="262" width="76" height="18" rx="6" />
    <rect className="a" x="166" y="282" width="68" height="16" rx="6" />
    <path className="a2" d="M178 298h44l-8 18h-28z" />
    <Sparkle x={94} y={250} r={9} />
    <Sparkle x={316} y={232} r={7} className="b2" />
  </Art>
);

export default Lightbulb;
