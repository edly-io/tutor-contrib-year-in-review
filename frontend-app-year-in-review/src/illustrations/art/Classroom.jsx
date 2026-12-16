import React from 'react';
import PropTypes from 'prop-types';

import { Art, Halo, Sparkle } from './parts';

const SHORT_HAIR = 'M-15 224c0-12 7-19 15-19s15 7 15 19c-5-6-10-8-15-8s-10 2-15 8z';
const LONG_HAIR = 'M-16 228c-2-15 6-24 16-24 9 0 18 7 16 24-3-9-9-13-16-13s-13 4-16 13z';

/** A learner at a desk, seen from the front, behind an open laptop. */
const Learner = ({
  x, head, body, hair,
}) => (
  <g transform={`translate(${x} 0)`}>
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
};

/** Intro: an online classroom. A lesson on the big screen, a teacher, learners on laptops. */
const Classroom = () => (
  <Art>
    <Halo cx={200} cy={150} r={175} />
    {/* Window with daylight */}
    <rect className="s2" x="24" y="74" width="66" height="92" rx="8" />
    <path className="kp n" strokeWidth="3" opacity=".45" d="M57 74v92M24 120h66" />
    {/* The lesson on screen: video, progress, a small chart */}
    <rect className="i" x="106" y="48" width="188" height="122" rx="12" />
    <rect className="a3" x="116" y="58" width="168" height="102" rx="7" />
    <circle className="b" cx="214" cy="100" r="21" />
    <path className="p" d="M207 88l19 12-19 12z" />
    <rect className="a" x="130" y="114" width="8" height="18" rx="2" />
    <rect className="a" x="142" y="102" width="8" height="30" rx="2" />
    <rect className="b2" x="154" y="92" width="8" height="40" rx="2" />
    <rect className="s2" x="130" y="72" width="40" height="6" rx="3" />
    <rect className="s2" x="250" y="72" width="22" height="22" rx="11" />
    <rect className="s2" x="130" y="142" width="140" height="6" rx="3" />
    <rect className="b2" x="130" y="142" width="88" height="6" rx="3" />
    <rect className="a2" x="190" y="170" width="20" height="10" />
    {/* Clock and shelf */}
    <circle className="p" cx="340" cy="80" r="20" />
    <path className="ki n" strokeWidth="3" d="M340 68v12l8 6" />
    <rect className="a2" x="314" y="140" width="70" height="6" rx="3" />
    <rect className="b" x="320" y="112" width="10" height="28" rx="2" />
    <rect className="y" x="332" y="118" width="9" height="22" rx="2" />
    <rect className="c" x="343" y="108" width="11" height="32" rx="2" />
    <rect className="p" x="357" y="122" width="22" height="18" rx="3" transform="rotate(-8 368 131)" />
    {/* Teacher */}
    <path className="c" d="M300 268v-58c0-13 9-22 20-22s20 9 20 22v58z" />
    <circle className="y" cx="320" cy="170" r="14" />
    <path className="i" d="M305 168c0-12 7-18 15-18s15 6 15 18c-4-3-8-10-15-10s-11 7-15 10z" />
    <path className="kp n" strokeWidth="5" d="M302 222l-36-30" />
    <circle className="b2" cx="264" cy="190" r="4" />
    {/* Floor */}
    <rect className="s" x="0" y="296" width="400" height="104" />
    {/* Plant */}
    <ellipse className="l" cx="30" cy="250" rx="10" ry="24" transform="rotate(-22 30 250)" />
    <ellipse className="l" cx="48" cy="246" rx="10" ry="26" transform="rotate(18 48 246)" />
    <ellipse className="l" cx="40" cy="236" rx="9" ry="26" />
    <path className="b" d="M24 268h32l-4 34h-24z" />
    {/* Desks and learners */}
    <Learner x={96} head="y" body="b" hair="i" />
    <Learner x={160} head="b2" body="a" hair="a3" />
    <Learner x={244} head="c" body="y" hair="i" />
    <rect className="a2" x="58" y="296" width="140" height="12" rx="4" />
    <rect className="a2" x="214" y="296" width="140" height="12" rx="4" />
    <rect className="a3" x="70" y="308" width="8" height="34" />
    <rect className="a3" x="178" y="308" width="8" height="34" />
    <rect className="a3" x="226" y="308" width="8" height="34" />
    <rect className="a3" x="334" y="308" width="8" height="34" />
    <Sparkle x={128} y={194} r={7} />
    <Sparkle x={372} y={262} r={7} className="y" />
    <Sparkle x={372} y={190} r={6} className="b2" />
  </Art>
);

export default Classroom;
