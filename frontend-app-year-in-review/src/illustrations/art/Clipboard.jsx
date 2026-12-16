import React from 'react';

import {
  Art, Check, Halo, Shadow, Sparkle, Star,
} from './parts';

const rows = [0, 1, 2];

/** Evaluations: a clipboard with an evaluation form (checks and a star rating) and a pen. */
const Clipboard = () => (
  <Art>
    <Halo />
    <Shadow cy={334} rx={110} />
    <g transform="rotate(-4 200 190)">
      <rect className="a3" x="98" y="44" width="204" height="276" rx="16" />
      <rect className="p" x="114" y="70" width="172" height="236" rx="8" />
      {/* Clip */}
      <rect className="a2" x="160" y="30" width="80" height="34" rx="10" />
      <circle className="a3" cx="200" cy="40" r="6" />
      <rect className="a2" x="136" y="88" width="96" height="10" rx="5" />
      {rows.map((i) => (
        <g key={i}>
          <rect className="b" x="134" y={118 + i * 40} width="22" height="22" rx="5" />
          <Check x={145} y={129 + i * 40} s={0.8} />
          <rect className="t" x="166" y={122 + i * 40} width={94 - i * 14} height="7" rx="3.5" />
          <rect className="t" x="166" y={133 + i * 40} width={64 + i * 8} height="5" rx="2.5" />
        </g>
      ))}
      <Star x={146} y={260} r={11} className="y" />
      <Star x={172} y={260} r={11} className="y" />
      <Star x={198} y={260} r={11} className="y" />
      <Star x={224} y={260} r={11} className="y" />
      <Star x={250} y={260} r={11} className="t" />
      <rect className="t" x="136" y="282" width="128" height="6" rx="3" />
    </g>
    {/* Pen */}
    <g transform="rotate(35 316 210)">
      <rect className="b" x="306" y="120" width="20" height="130" rx="6" />
      <rect className="a2" x="306" y="120" width="20" height="22" rx="6" />
      <path className="y" d="M306 250h20l-10 26z" />
      <path className="i" d="M313 268h6l-3 8z" />
    </g>
    <Sparkle x={72} y={84} r={10} />
    <Sparkle x={340} y={64} r={8} className="y" />
    <Sparkle x={66} y={262} r={6} className="b2" />
  </Art>
);

export default Clipboard;
