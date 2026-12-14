import React from 'react';

import CardFrame from './CardFrame';
import { statPropType } from './propTypes';

/** Fallback for stat types this MFE has no card for: shows `value` if present. */
const GenericCard = ({ stat }) => (
  <CardFrame stat={stat}>
    {stat.data.value !== undefined && <div className="yir-number">{String(stat.data.value)}</div>}
  </CardFrame>
);

GenericCard.propTypes = { stat: statPropType.isRequired };

export default GenericCard;
