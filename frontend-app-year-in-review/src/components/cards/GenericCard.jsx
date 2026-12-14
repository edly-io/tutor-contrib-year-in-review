import React from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';

import { CountUp } from '../../animations';
import CardFrame from './CardFrame';
import { cardPropTypes } from './propTypes';

/** Fallback for stat types this MFE has no card for: shows `value` (and `label`) if present. */
const GenericCard = ({ stat, featured = false }) => {
  const intl = useIntl();
  const { value, label } = stat.data;
  return (
    <CardFrame stat={stat} featured={featured}>
      {value !== undefined && value !== null && (
        <p className="yir-number">
          {typeof value === 'number' ? <CountUp value={value} format={intl.formatNumber} /> : String(value)}
        </p>
      )}
      {typeof label === 'string' && label && <p className="yir-card__meta">{label}</p>}
    </CardFrame>
  );
};

GenericCard.propTypes = cardPropTypes;

export default GenericCard;
