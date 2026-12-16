import React from 'react';

import {
  Art, Halo, Shadow, Sparkle,
} from './parts';

// Intensity 0-4 of each cell, row by row (7 days x 10 weeks).
const LEVELS = ['0120341021', '1203420132', '2341031224', '0122430341', '1034212043', '2140324102', '0213041321'].join('');

/** Your learning calendar: a calendar grid lit by activity. */
const HeatGrid = () => (
  <Art>
    <Halo />
    <Shadow cy={318} rx={140} />
    <rect className="i" x="62" y="92" width="276" height="214" rx="18" />
    <rect className="i" x="104" y="76" width="12" height="30" rx="6" />
    <rect className="i" x="284" y="76" width="12" height="30" rx="6" />
    {Array.from(LEVELS, (level, i) => (
      <rect
        key={i}
        className={`h${level}`}
        x={84 + (i % 10) * 24}
        y={116 + Math.floor(i / 10) * 26}
        width="18"
        height="20"
        rx="4"
      />
    ))}
    <Sparkle x={356} y={84} r={10} />
    <Sparkle x={48} y={262} r={7} className="y" />
  </Art>
);

export default HeatGrid;
