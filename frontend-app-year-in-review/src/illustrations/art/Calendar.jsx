import React from 'react';

import {
  Art, Check, Halo, Shadow, Sparkle,
} from './parts';

const DONE = new Set([0, 2, 3, 5, 6, 7, 9, 11, 12, 13, 16, 17, 18]);

/** Days you learned: a calendar page with ticked days and a sun. */
const Calendar = () => (
  <Art>
    <Halo />
    <Shadow cy={312} rx={110} />
    <circle className="y" cx="300" cy="92" r="28" />
    <path className="ky n" strokeWidth="5" d="M300 46v-12M300 150v-12M346 92h12M242 92h12M332 60l8-8M260 132l-8 8M332 124l8 8" />
    <rect className="p" x="96" y="96" width="208" height="206" rx="16" />
    <path className="b" d="M96 112c0-9 7-16 16-16h176c9 0 16 7 16 16v34H96z" />
    <rect className="i" x="134" y="82" width="12" height="30" rx="6" />
    <rect className="i" x="254" y="82" width="12" height="30" rx="6" />
    <rect className="p" x="150" y="114" width="100" height="10" rx="5" opacity=".8" />
    {Array.from({ length: 20 }, (_, i) => {
      const x = 126 + (i % 5) * 37;
      const y = 172 + Math.floor(i / 5) * 32;
      return DONE.has(i)
        ? (
          <g key={i}>
            <circle className="b" cx={x} cy={y} r="12" />
            <Check x={x} y={y} s={0.8} />
          </g>
        )
        : <circle key={i} className="t" cx={x} cy={y} r="12" />;
    })}
    <Sparkle x={84} y={84} r={10} />
    <Sparkle x={330} y={250} r={7} className="b2" />
  </Art>
);

export default Calendar;
