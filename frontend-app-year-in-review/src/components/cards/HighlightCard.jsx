import React from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';

import { CountUp } from '../../animations';
import CardFrame from './CardFrame';
import { cardPropTypes } from './propTypes';

/** A badge-like card: a value (number or text) and its label, with a confetti burst. */
const HighlightCard = ({ stat, featured = false }) => {
  const intl = useIntl();
  const { value, label } = stat.data;
  return (
    <CardFrame stat={stat} featured={featured}>
      <p className="yir-number">
        {typeof value === 'number' ? <CountUp value={value} format={intl.formatNumber} /> : String(value ?? '')}
      </p>
      {label && <p className="yir-card__meta">{label}</p>}
    </CardFrame>
  );
};

HighlightCard.propTypes = cardPropTypes;

export default HighlightCard;
