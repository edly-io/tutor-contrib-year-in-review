import React from 'react';

import {
  Art, Halo, Shadow, Sparkle,
} from './parts';

// [x offset, width, height, class] of the books on each shelf.
const SHELVES = [
  [[0, 16, 52, 'b'], [18, 12, 44, 'y'], [32, 18, 56, 'c'], [52, 14, 40, 'p'], [68, 20, 50, 'a'], [92, 12, 46, 'b2'], [106, 16, 56, 'y'], [140, 18, 48, 'c'], [160, 14, 54, 'b']],
  [[0, 20, 50, 'a'], [22, 14, 56, 'c'], [38, 12, 42, 'b'], [54, 18, 52, 'p'], [74, 14, 48, 'y'], [112, 20, 56, 'b2'], [134, 12, 44, 'a'], [148, 16, 50, 'c'], [166, 12, 40, 'y']],
];

/** Library publishes: shelves of content, with a new item going up. */
const Library = () => (
  <Art>
    <Halo />
    <Shadow cy={322} rx={136} />
    <rect className="a2" x="82" y="82" width="236" height="236" rx="12" />
    <rect className="a3" x="96" y="96" width="208" height="208" rx="6" />
    {SHELVES.map((books, shelf) => {
      const base = 168 + shelf * 76;
      return (
        <g key={base}>
          {books.map(([dx, w, h, className]) => (
            <rect key={dx} className={className} x={110 + dx} y={base - h} width={w} height={h} rx="3" />
          ))}
          <rect className="a2" x="96" y={base} width="208" height="10" />
        </g>
      );
    })}
    <rect className="p" x="110" y="262" width="60" height="34" rx="4" />
    <rect className="t" x="118" y="272" width="44" height="5" rx="2.5" />
    <rect className="t" x="118" y="282" width="30" height="5" rx="2.5" />
    {/* Publish */}
    <circle className="b" cx="306" cy="96" r="36" />
    <path className="kp n" strokeWidth="7" d="M306 116V78M290 92l16-16 16 16" />
    <Sparkle x={70} y={70} r={10} />
    <Sparkle x={350} y={168} r={7} className="y" />
  </Art>
);

export default Library;
