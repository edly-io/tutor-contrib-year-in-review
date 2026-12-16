import React from 'react';

import {
  Art, Halo, Sparkle, Star,
} from './parts';

const RAYS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

/** Any highlight: a medal on its ribbon, with rays. */
const Medal = () => (
  <Art>
    <Halo cy={210} />
    {RAYS.map((angle) => (
      <path key={angle} className="ks2 n" strokeWidth="10" transform={`rotate(${angle} 200 230)`} d="M200 112v-30" />
    ))}
    <path className="b" d="M150 60h44l26 112h-44z" />
    <path className="b2" d="M250 60h-44l-26 112h44z" />
    <circle className="y" cx="200" cy="230" r="70" />
    <circle className="ka n" strokeWidth="6" cx="200" cy="230" r="54" opacity=".6" />
    <Star x={200} y={232} r={34} />
    <Sparkle x={96} y={120} r={10} />
    <Sparkle x={312} y={300} r={8} className="b2" />
  </Art>
);

export default Medal;
