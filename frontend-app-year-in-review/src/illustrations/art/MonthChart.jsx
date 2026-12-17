import React from 'react';

import {
  Art, Halo, Shadow, Sparkle,
} from './parts';

const BARS = [34, 52, 44, 70, 62, 96, 82, 112];

/** Your year, month by month: a board with monthly bars and a rising line. */
const MonthChart = () => (
  <Art>
    <Halo />
    <Shadow cy={326} rx={120} />
    <rect className="a2" x="150" y="278" width="10" height="44" />
    <rect className="a2" x="240" y="278" width="10" height="44" />
    <rect className="i" x="70" y="82" width="260" height="200" rx="16" />
    <path className="kp n" strokeWidth="2" opacity=".25" d="M96 252h208M96 212h208M96 172h208M96 132h208" />
    {BARS.map((h, i) => (
      <rect key={h} className={i === 7 ? 'b' : 'a'} x={102 + i * 26} y={252 - h} width="16" height={h} rx="4" />
    ))}
    <path className="ky n" strokeWidth="5" d="M110 214l52-30 26 14 54-48 44-26" />
    <path className="y" d="M298 117l-10.4 17.7-10.2-17.2z" />
    {/* Month tab */}
    <rect className="b2" x="52" y="58" width="64" height="58" rx="10" />
    <rect className="p" x="52" y="78" width="64" height="38" rx="6" />
    <rect className="i" x="66" y="50" width="8" height="18" rx="4" />
    <rect className="i" x="94" y="50" width="8" height="18" rx="4" />
    <rect className="t" x="64" y="90" width="40" height="6" rx="3" />
    <rect className="t" x="64" y="102" width="26" height="6" rx="3" />
    <Sparkle x={344} y={66} r={10} />
    <Sparkle x={346} y={300} r={7} className="b2" />
  </Art>
);

export default MonthChart;
