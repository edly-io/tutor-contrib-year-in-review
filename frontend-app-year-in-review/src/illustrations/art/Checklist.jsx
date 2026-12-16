import React from 'react';

import {
  Art, Check, Halo, Shadow, Sparkle,
} from './parts';

const rows = [118, 162, 206];

/** Learning activities completed: a clipboard with ticked tasks. */
const Checklist = () => (
  <Art>
    <Halo />
    <Shadow cy={318} rx={110} />
    <rect className="a2" x="116" y="70" width="168" height="240" rx="16" />
    <rect className="p" x="132" y="96" width="136" height="198" rx="8" />
    <rect className="i" x="164" y="58" width="72" height="28" rx="9" />
    <circle className="a2" cx="200" cy="66" r="5" />
    {rows.map((y, index) => (
      <g key={y}>
        {index < 2
          ? (
            <>
              <circle className="b" cx="156" cy={y} r="12" />
              <Check x={156} y={y} s={0.9} />
            </>
          )
          : <circle className="ka n" strokeWidth="3" cx="156" cy={y} r="11" />}
        <rect className="t" x="178" y={y - 9} width="74" height="8" rx="4" />
        <rect className="t" x="178" y={y + 3} width="48" height="6" rx="3" />
      </g>
    ))}
    <rect className="t" x="146" y="240" width="106" height="8" rx="4" />
    <rect className="t" x="146" y="258" width="80" height="8" rx="4" />
    {/* Pencil */}
    <g transform="rotate(38 300 180)">
      <rect className="y" x="290" y="120" width="20" height="96" rx="3" />
      <rect className="b2" x="290" y="112" width="20" height="14" rx="3" />
      <path className="p" d="M290 216h20l-10 22z" />
      <path className="i" d="M296 229h8l-4 9z" />
    </g>
    {/* Done badge */}
    <circle className="b" cx="272" cy="276" r="32" />
    <circle className="kp n" strokeWidth="3" cx="272" cy="276" r="25" opacity=".5" />
    <Check x={272} y={276} s={2} />
    <Sparkle x={96} y={104} r={10} />
    <Sparkle x={86} y={250} r={7} className="y" />
  </Art>
);

export default Checklist;
