import React from 'react';

import {
  Art, Halo, Sparkle, Star,
} from './parts';

/** Feedback: two people trading speech bubbles (a comment and a few stars). */
const Chat = () => (
  <Art>
    <Halo />
    {/* Bubble from the left: a written comment */}
    <rect className="p" x="44" y="70" width="176" height="104" rx="22" />
    <path className="p" d="M86 170l-10 34 34-30z" />
    <rect className="a2" x="66" y="94" width="110" height="10" rx="5" />
    <rect className="t" x="66" y="114" width="132" height="8" rx="4" />
    <rect className="t" x="66" y="130" width="96" height="8" rx="4" />
    <rect className="b2" x="66" y="148" width="54" height="8" rx="4" />
    {/* Bubble from the right: stars */}
    <rect className="b" x="190" y="186" width="168" height="80" rx="22" />
    <path className="b" d="M318 262l12 32-34-26z" />
    <Star x={226} y={226} r={14} />
    <Star x={262} y={226} r={14} />
    <Star x={298} y={226} r={14} />
    <Star x={332} y={226} r={11} className="b2" />
    {/* Small bubble: typing */}
    <rect className="c" x="268" y="92" width="70" height="40" rx="18" />
    <circle className="p" cx="288" cy="112" r="5" />
    <circle className="p" cx="303" cy="112" r="5" />
    <circle className="p" cx="318" cy="112" r="5" />
    {/* The two people */}
    <circle className="y" cx="70" cy="262" r="24" />
    <path className="i" d="M47 258c0-18 10-28 23-28s23 10 23 28c-6-8-13-12-23-12s-17 4-23 12z" />
    <path className="a" d="M30 360v-36c0-24 18-40 40-40s40 16 40 40v36z" />
    <circle className="b2" cx="352" cy="318" r="22" />
    <path className="a3" d="M330 316c-1-17 9-27 22-27s23 10 22 27c-5-9-12-13-22-13s-17 4-22 13z" />
    <path className="c" d="M312 410v-30c0-24 18-40 40-40s40 16 40 40v30z" />
    <Sparkle x={160} y={232} r={10} />
    <Sparkle x={356} y={60} r={8} className="y" />
    <Sparkle x={36} y={48} r={6} className="b2" />
  </Art>
);

export default Chat;
