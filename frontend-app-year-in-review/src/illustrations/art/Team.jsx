import React from 'react';
import PropTypes from 'prop-types';

import {
  Art, Halo, Sparkle,
} from './parts';

const Person = ({
  x, y, s, head, body, hair,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className={body} d="M-40 90V58c0-26 18-44 40-44s40 18 40 44v32z" />
    <circle className={head} cx="0" cy="-8" r="26" />
    <path className={hair} d="M-27-10c-2-22 10-36 27-36s30 14 27 36c-8-12-16-17-27-17s-19 5-27 17z" />
  </g>
);
Person.propTypes = {
  x: PropTypes.number.isRequired,
  y: PropTypes.number.isRequired,
  s: PropTypes.number.isRequired,
  head: PropTypes.string.isRequired,
  body: PropTypes.string.isRequired,
  hair: PropTypes.string.isRequired,
};

/** Course teams you joined: three course authors around a shared table. */
const Team = () => (
  <Art>
    <Halo />
    <path className="ka n" strokeWidth="3" strokeDasharray="2 10" d="M120 118c30-40 130-40 160 0" />
    <Person x={118} y={186} s={0.85} head="c" body="a" hair="i" />
    <Person x={282} y={186} s={0.85} head="b2" body="y" hair="a3" />
    <Person x={200} y={168} s={1.05} head="y" body="b" hair="i" />
    <ellipse className="a2" cx="200" cy="286" rx="150" ry="26" />
    <rect className="a3" x="70" y="286" width="260" height="20" rx="6" />
    <rect className="p" x="150" y="266" width="58" height="14" rx="3" transform="rotate(-6 179 273)" />
    <rect className="b2" x="222" y="268" width="40" height="12" rx="3" transform="rotate(8 242 274)" />
    {/* Chat bubbles */}
    <rect className="p" x="60" y="72" width="64" height="38" rx="12" />
    <path className="p" d="M80 108l-4 14 14-12z" />
    <circle className="b" cx="78" cy="91" r="4" />
    <circle className="b" cx="92" cy="91" r="4" />
    <circle className="b" cx="106" cy="91" r="4" />
    <rect className="b" x="276" y="66" width="64" height="38" rx="12" />
    <path className="b" d="M320 102l4 14-14-12z" />
    <rect className="p" x="290" y="78" width="36" height="6" rx="3" />
    <rect className="p" x="290" y="88" width="24" height="6" rx="3" />
    <Sparkle x={200} y={56} r={10} />
    <Sparkle x={352} y={220} r={7} className="y" />
  </Art>
);

export default Team;
