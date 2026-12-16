import React from 'react';

import {
  Art, Halo, Sparkle,
} from './parts';

const LEVELS = ['1302', '4213', '0341', '2140'].join('');

/** Any heatmap: a tilted mosaic of tiles of growing intensity. */
const Mosaic = () => (
  <Art>
    <Halo />
    <g transform="rotate(-12 200 200)">
      {Array.from(LEVELS, (level, i) => (
        <rect
          key={i}
          className={`h${level}`}
          x={104 + (i % 4) * 50}
          y={104 + Math.floor(i / 4) * 50}
          width="42"
          height="42"
          rx="10"
        />
      ))}
    </g>
    <Sparkle x={88} y={88} r={10} />
    <Sparkle x={320} y={320} r={8} className="y" />
  </Art>
);

export default Mosaic;
