import React from 'react';
import PropTypes from 'prop-types';

import { Art, Sparkle } from './parts';

const SHORT_HAIR = 'M-15 224c0-12 7-19 15-19s15 7 15 19c-5-6-10-8-15-8s-10 2-15 8z';
const LONG_HAIR = 'M-16 228c-2-15 6-24 16-24 9 0 18 7 16 24-3-9-9-13-16-13s-13 4-16 13z';

/** A learner at a desk, seen from the front, behind an open laptop. */
const Learner = ({
  x, head, body, hair, s = 1,
}) => (
  <g transform={`translate(${x} 300) scale(${s}) translate(0 -300)`}>
    <path className={body} d="M-24 300v-26c0-15 11-26 24-26s24 11 24 26v26z" />
    <circle className={head} cx="0" cy="226" r="15" />
    <path className={hair} d={hair === 'i' ? SHORT_HAIR : LONG_HAIR} />
    <path className="p" d="M-22 296l4-30h36l4 30z" />
    <circle className="s2" cx="0" cy="282" r="4" />
  </g>
);
Learner.propTypes = {
  x: PropTypes.number.isRequired,
  head: PropTypes.string.isRequired,
  body: PropTypes.string.isRequired,
  hair: PropTypes.string.isRequired,
  s: PropTypes.number,
};

/** A pendant lamp hanging from the ceiling, with its pool of light. */
const Lamp = ({ x, len }) => (
  <g>
    <path className="ks2 n" strokeWidth="2" d={`M${x} -10V${len}`} />
    <circle className="yir-art__glow yir-art__glow--lamp" cx={x} cy={len + 14} r="34" fill="url(#yir-classroom-lamp)" />
    <path className="a3" d={`M${x - 14} ${len + 12}c0-9 6-14 14-14s14 5 14 14z`} />
    <ellipse className="y" cx={x} cy={len + 12} rx="9" ry="3" />
  </g>
);
Lamp.propTypes = { x: PropTypes.number.isRequired, len: PropTypes.number.isRequired };

// Dust motes floating in the light: [x, y, r, seconds, delay]. Moved by CSS (full motion only).
const MOTES = [
  [48, 210, 2.2, 9, 0], [86, 150, 1.6, 11, 2.5], [132, 196, 2.6, 10, 5], [170, 128, 1.4, 12, 1],
  [212, 216, 2, 9.5, 3.5], [248, 140, 1.8, 13, 6], [286, 204, 2.4, 10.5, 0.5], [322, 120, 1.5, 12, 4],
  [356, 182, 2.2, 11.5, 7], [26, 120, 1.4, 10, 8], [380, 236, 1.8, 9, 2], [110, 252, 1.6, 12.5, 6.5],
  [196, 92, 1.3, 14, 9], [268, 262, 2, 10, 4.5],
];

/**
 * Intro: an online classroom in three depth layers (far: wall, window and lamps; mid: the lesson
 * screen, teacher and shelf; near: desks and learners), with a glow behind the screen and dust
 * motes in the light. In full motion the layers drift at different speeds (parallax), the glow
 * breathes and the motes float (CSS in `src/index.scss`, `.yir-art--scene`); otherwise it is still.
 */
const Classroom = () => (
  <Art className="yir-art--scene">
    <defs>
      <radialGradient id="yir-classroom-glow">
        <stop offset="0" className="yir-art__stop yir-art__stop--glow" stopOpacity=".55" />
        <stop offset="1" className="yir-art__stop yir-art__stop--glow" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="yir-classroom-lamp">
        <stop offset="0" className="yir-art__stop yir-art__stop--warm" stopOpacity=".5" />
        <stop offset="1" className="yir-art__stop yir-art__stop--warm" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="yir-classroom-beam" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" className="yir-art__stop yir-art__stop--light" stopOpacity=".22" />
        <stop offset="1" className="yir-art__stop yir-art__stop--light" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Far layer: the back wall, a window onto a city, a light beam, lamps. */}
    <g className="yir-art__layer yir-art__layer--far">
      <circle className="s" cx="200" cy="150" r="190" />
      <rect className="s2" x="14" y="62" width="82" height="112" rx="10" />
      <path className="a3" opacity=".55" d="M18 150h10v-18h10v-14h12v22h8v-30h12v24h8v-8h12v40H18z" />
      <circle className="y" opacity=".8" cx="74" cy="92" r="9" />
      <path className="kp n" strokeWidth="3" opacity=".4" d="M55 62v112M14 116h82" />
      <path d="M96 66L250 300H180L14 174z" fill="url(#yir-classroom-beam)" />
      <Lamp x={132} len={20} />
      <Lamp x={270} len={8} />
      <rect className="s2" x="326" y="196" width="60" height="4" rx="2" />
      <rect className="s" x="330" y="168" width="22" height="28" rx="3" />
      <rect className="s" x="356" y="176" width="16" height="20" rx="3" />
    </g>

    {/* Mid layer: the glowing lesson screen, the teacher, a clock and a shelf. */}
    <g className="yir-art__layer yir-art__layer--mid">
      <circle className="yir-art__glow" cx="200" cy="112" r="118" fill="url(#yir-classroom-glow)" />
      <rect className="i" x="104" y="44" width="192" height="128" rx="13" />
      <rect className="a3" x="114" y="54" width="172" height="108" rx="8" />
      <circle className="b" cx="216" cy="98" r="22" />
      <path className="p" d="M208 86l20 12-20 12z" />
      <rect className="a" x="130" y="114" width="8" height="18" rx="2" />
      <rect className="a" x="142" y="102" width="8" height="30" rx="2" />
      <rect className="b2" x="154" y="92" width="8" height="40" rx="2" />
      <rect className="s2" x="130" y="70" width="40" height="6" rx="3" />
      <rect className="s2" x="254" y="68" width="22" height="22" rx="11" />
      <rect className="s2" x="130" y="144" width="140" height="6" rx="3" />
      <rect className="b2" x="130" y="144" width="92" height="6" rx="3" />
      <rect className="a2" x="190" y="172" width="20" height="10" />
      {/* Clock and shelf */}
      <circle className="p" cx="344" cy="78" r="20" />
      <path className="ki n" strokeWidth="3" d="M344 66v12l8 6" />
      <rect className="a2" x="318" y="140" width="72" height="6" rx="3" />
      <rect className="b" x="324" y="112" width="10" height="28" rx="2" />
      <rect className="y" x="336" y="118" width="9" height="22" rx="2" />
      <rect className="c" x="347" y="108" width="11" height="32" rx="2" />
      <rect className="p" x="361" y="122" width="22" height="18" rx="3" transform="rotate(-8 372 131)" />
      {/* Teacher, beside the screen, pointing at the lesson */}
      <g transform="translate(4 0)">
        <path className="c" d="M302 270v-58c0-13 9-22 20-22s20 9 20 22v58z" />
        <circle className="y" cx="322" cy="172" r="14" />
        <path className="i" d="M307 170c0-12 7-18 15-18s15 6 15 18c-4-3-8-10-15-10s-11 7-15 10z" />
        <path className="kp n" strokeWidth="5" d="M304 224l-36-36" />
        <circle className="b2" cx="266" cy="186" r="4" />
      </g>
      <Sparkle x={86} y={36} r={8} />
      <Sparkle x={316} y={34} r={6} className="y" />
    </g>

    {/* Near layer: the floor, desks with learners on laptops, a plant. */}
    <g className="yir-art__layer yir-art__layer--near">
      <rect className="s" x="-40" y="296" width="480" height="140" />
      <ellipse className="l" cx="26" cy="250" rx="10" ry="24" transform="rotate(-22 26 250)" />
      <ellipse className="l" cx="44" cy="246" rx="10" ry="26" transform="rotate(18 44 246)" />
      <ellipse className="l" cx="36" cy="236" rx="9" ry="26" />
      <path className="b" d="M20 268h32l-4 34h-24z" />
      <Learner x={78} head="y" body="b" hair="i" />
      <Learner x={134} head="b2" body="a" hair="a3" />
      <Learner x={204} head="c" body="y" hair="i" />
      <Learner x={258} head="a" body="b2" hair="a3" s={0.94} />
      <rect className="a2" x="48" y="296" width="114" height="12" rx="4" />
      <rect className="a2" x="176" y="296" width="114" height="12" rx="4" />
      <rect className="a3" x="58" y="308" width="8" height="34" />
      <rect className="a3" x="146" y="308" width="8" height="34" />
      <rect className="a3" x="186" y="308" width="8" height="34" />
      <rect className="a3" x="274" y="308" width="8" height="34" />
      <Sparkle x={124} y={196} r={7} />
      <Sparkle x={376} y={262} r={7} className="y" />
    </g>

    {/* Dust motes in the light. */}
    <g className="yir-art__motes">
      {MOTES.map(([cx, cy, r, duration, delay]) => (
        <circle
          key={`${cx}-${cy}`}
          className="yir-art__mote p"
          cx={cx}
          cy={cy}
          r={r}
          style={{ '--yir-mote-duration': `${duration}s`, '--yir-mote-delay': `-${delay}s` }}
        />
      ))}
    </g>
  </Art>
);

export default Classroom;
