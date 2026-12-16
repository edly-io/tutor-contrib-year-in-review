import React from 'react';

import {
  Art, Halo, Shadow, Sparkle,
} from './parts';

/** Courses joined: a stack of course books with an open one on top. */
const Books = () => (
  <Art>
    <Halo />
    <Shadow cy={312} rx={130} />
    <rect className="b" x="92" y="268" width="216" height="38" rx="7" />
    <rect className="b2" x="92" y="282" width="216" height="7" />
    <rect className="p" x="276" y="272" width="26" height="30" rx="3" />
    <rect className="a" x="116" y="232" width="184" height="36" rx="7" />
    <rect className="p" x="116" y="245" width="184" height="6" opacity=".7" />
    <rect className="c" x="104" y="198" width="194" height="34" rx="7" />
    <rect className="i" x="128" y="198" width="10" height="34" opacity=".35" />
    <rect className="p" x="262" y="202" width="30" height="26" rx="3" />
    {/* Open book */}
    <path className="w" d="M200 196c-26-14-56-18-86-12V112c30-6 60-2 86 12z" />
    <path className="p" d="M200 196c26-14 56-18 86-12V112c-30-6-60-2-86 12z" />
    <path className="ki n" strokeWidth="3" d="M200 124v72" />
    <path className="ka n" strokeWidth="4" d="M130 132c18-3 36-1 52 5M130 148c18-3 36-1 52 5M130 164c18-3 36-1 52 5" />
    <path className="ka n" strokeWidth="4" d="M218 137c16-6 34-8 52-5M218 153c16-6 34-8 52-5" />
    <path className="b" d="M250 108h16v52l-8-8-8 8z" />
    <Sparkle x={92} y={110} r={11} />
    <Sparkle x={320} y={84} r={8} className="y" />
    <Sparkle x={330} y={210} r={6} className="b2" />
  </Art>
);

export default Books;
