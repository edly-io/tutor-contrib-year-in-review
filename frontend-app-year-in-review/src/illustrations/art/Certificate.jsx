import React from 'react';

import {
  Art, Halo, Shadow, Sparkle, Star,
} from './parts';

/** Certificates: a framed certificate on the wall and a rolled one tied with a ribbon. */
const Certificate = () => (
  <Art>
    <Halo cy={160} />
    {/* Frame on the wall */}
    <rect className="a3" x="92" y="42" width="216" height="164" rx="8" />
    <rect className="p" x="104" y="54" width="192" height="140" rx="4" />
    <rect className="ka n" strokeWidth="2" x="114" y="64" width="172" height="120" rx="3" />
    <rect className="a2" x="150" y="80" width="100" height="10" rx="5" />
    <rect className="t" x="132" y="100" width="136" height="6" rx="3" />
    <rect className="t" x="146" y="112" width="108" height="6" rx="3" />
    <path className="ki n" strokeWidth="2.5" d="M134 160c8-10 12-10 14-2s8 8 12-2 10-6 12 2" />
    <circle className="b" cx="254" cy="156" r="16" />
    <Star x={254} y={157} r={9} />
    <path className="ks2 n" strokeWidth="2" d="M200 42l-30-26h60z" />
    {/* Rolled certificate */}
    <Shadow cy={318} rx={140} />
    <g transform="rotate(-8 200 276)">
      <rect className="p" x="76" y="250" width="248" height="52" rx="26" />
      <ellipse className="t" cx="300" cy="276" rx="18" ry="26" />
      <ellipse className="a" cx="300" cy="276" rx="8" ry="13" />
      <rect className="b" x="182" y="248" width="28" height="56" />
      <path className="b" d="M190 302l-14 46 16-8 10 14 6-52z" />
      <path className="b2" d="M206 302l16 44-16-6-8 14-6-50z" />
      <circle className="y" cx="196" cy="276" r="16" />
      <Star x={196} y={277} r={9} className="b" />
    </g>
    <Sparkle x={60} y={90} r={10} />
    <Sparkle x={344} y={70} r={8} className="y" />
    <Sparkle x={350} y={220} r={6} className="b2" />
  </Art>
);

export default Certificate;
