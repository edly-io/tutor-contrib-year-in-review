import React from 'react';
import PropTypes from 'prop-types';

import {
  Art, Halo, Sparkle,
} from './parts';

const Person = ({
  x, y, s, head, body, hair,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className={body} d="M-38 96V60c0-24 17-42 38-42s38 18 38 42v36z" />
    <circle className={head} cx="0" cy="-6" r="24" />
    <path className={hair} d="M-25-8c-2-20 9-33 25-33s28 13 25 33c-7-11-15-15-25-15s-18 4-25 15z" />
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

const HEART = 'M0 12C-14 2-22-6-22-15c0-7 5-12 11-12 5 0 9 3 11 7 2-4 6-7 11-7 6 0 11 5 11 12 0 9-8 17-22 27z';

/** Members helped: a group of people linked together, with hearts above them. */
const People = () => (
  <Art>
    <Halo cy={200} />
    {/* Links between the people */}
    <path className="ka n" strokeWidth="3" strokeDasharray="2 9" d="M78 200C120 130 280 130 322 200M130 160c30-40 110-40 140 0" />
    <Person x={78} y={236} s={0.78} head="b2" body="c" hair="i" />
    <Person x={322} y={236} s={0.78} head="c" body="b2" hair="a3" />
    <Person x={140} y={212} s={0.9} head="y" body="a" hair="a3" />
    <Person x={260} y={212} s={0.9} head="a" body="y" hair="i" />
    <Person x={200} y={196} s={1.08} head="y" body="b" hair="i" />
    {/* Hearts */}
    <path className="b" transform="translate(200 72) scale(1.3)" d={HEART} />
    <path className="b2" transform="translate(110 104) scale(.8)" d={HEART} />
    <path className="b2" transform="translate(296 96) scale(.7)" d={HEART} />
    <rect className="a3" x="-20" y="320" width="440" height="100" />
    <Sparkle x={52} y={70} r={10} />
    <Sparkle x={356} y={150} r={8} className="y" />
    <Sparkle x={168} y={40} r={6} className="y" />
  </Art>
);

export default People;
