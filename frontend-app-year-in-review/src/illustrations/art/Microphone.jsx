import React from 'react';

import {
  Art, Halo, Shadow, Sparkle,
} from './parts';

const heads = [40, 92, 144, 256, 308, 360];

/** Speeches: a microphone on a stage under a spotlight, sound waves, an audience in front. */
const Microphone = () => (
  <Art>
    <Halo cy={170} />
    {/* Spotlight */}
    <path className="s2" d="M176 -10h48l86 320H90z" />
    <ellipse className="s2" cx="200" cy="300" rx="112" ry="16" />
    {/* Stage */}
    <rect className="a3" x="-20" y="300" width="440" height="20" />
    <rect className="i" x="-20" y="320" width="440" height="100" />
    {/* Sound waves */}
    <path className="kb n" strokeWidth="6" d="M262 96c14 16 14 44 0 60M138 96c-14 16-14 44 0 60" />
    <path className="kc n" strokeWidth="5" opacity=".8" d="M284 78c26 28 26 76 0 96M116 78c-26 28-26 76 0 96" />
    {/* Microphone */}
    <rect className="a2" x="196" y="164" width="8" height="128" rx="4" />
    <path className="a3" d="M166 296c0-10 14-14 34-14s34 4 34 14z" />
    <path className="kp n" strokeWidth="6" d="M170 118v14c0 18 13 30 30 30s30-12 30-30v-14" />
    <rect className="p" x="178" y="56" width="44" height="88" rx="22" />
    <path className="ka n" strokeWidth="3" d="M182 80h36M182 92h36M182 104h36" />
    <rect className="b" x="178" y="114" width="44" height="12" />
    <Shadow cy={300} rx={60} ry={6} />
    {/* Audience */}
    {heads.map((x, i) => (
      <g key={x}>
        <circle className={['c', 'y', 'b2', 'a', 'b', 'c'][i]} cx={x} cy="346" r="18" />
        <path className="a3" d={`M${x - 30} 400c0-22 13-34 30-34s30 12 30 34z`} />
      </g>
    ))}
    <Sparkle x={70} y={60} r={10} />
    <Sparkle x={334} y={48} r={8} className="y" />
    <Sparkle x={340} y={226} r={6} className="b2" />
  </Art>
);

export default Microphone;
