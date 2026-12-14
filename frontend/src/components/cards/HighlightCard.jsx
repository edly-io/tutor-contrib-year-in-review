import React from 'react';

import CardFrame from './CardFrame';
import { statPropType } from './propTypes';

const HighlightCard = ({ stat }) => (
  <CardFrame stat={stat}>
    <div className="yir-number">{stat.data.value}</div>
    {stat.data.label && <div className="text-muted">{stat.data.label}</div>}
  </CardFrame>
);

HighlightCard.propTypes = { stat: statPropType.isRequired };

export default HighlightCard;
