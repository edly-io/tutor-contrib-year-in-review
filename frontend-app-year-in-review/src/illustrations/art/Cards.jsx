import React from 'react';
import PropTypes from 'prop-types';

import {
  Art, Halo, Shadow, Sparkle,
} from './parts';

const Item = ({ y, dot, rotate = 0 }) => (
  <g transform={`rotate(${rotate} 200 ${y + 26})`}>
    <rect className="p" x="96" y={y} width="208" height="52" rx="12" />
    <circle className={dot} cx="124" cy={y + 26} r="12" />
    <rect className="t" x="146" y={y + 15} width="120" height="8" rx="4" />
    <rect className="t" x="146" y={y + 29} width="80" height="7" rx="3.5" />
  </g>
);
Item.propTypes = { y: PropTypes.number.isRequired, dot: PropTypes.string.isRequired, rotate: PropTypes.number };

/** Any list: a stack of item cards. */
const Cards = () => (
  <Art>
    <Halo />
    <Shadow cy={310} rx={120} />
    <Item y={228} dot="c" rotate={4} />
    <Item y={168} dot="y" rotate={-3} />
    <Item y={108} dot="b" />
    <Sparkle x={84} y={96} r={10} />
    <Sparkle x={324} y={286} r={7} className="b2" />
  </Art>
);

export default Cards;
