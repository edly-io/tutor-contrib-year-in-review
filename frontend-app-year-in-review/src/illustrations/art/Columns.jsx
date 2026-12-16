import React from 'react';

import {
  Art, Halo, Shadow, Sparkle,
} from './parts';

const COLUMNS = [60, 96, 78, 132, 170];

/** Any bar chart: columns growing to the right, and a rising arrow. */
const Columns = () => (
  <Art>
    <Halo />
    <Shadow cy={300} rx={130} />
    {COLUMNS.map((h, i) => (
      <rect key={h} className={i === 4 ? 'b' : 'a'} x={98 + i * 44} y={290 - h} width="30" height={h} rx="7" />
    ))}
    <rect className="a2" x="80" y="290" width="240" height="8" rx="4" />
    <path className="ky n" strokeWidth="7" d="M96 214l64-46 40 22 92-86" />
    <path className="y" d="M304 92l-6 40-30-30z" />
    <Sparkle x={86} y={96} r={10} />
    <Sparkle x={330} y={200} r={7} className="b2" />
  </Art>
);

export default Columns;
