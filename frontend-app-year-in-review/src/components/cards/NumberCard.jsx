import React from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../../messages';
import { CountUp } from '../../animations';
import CardFrame from './CardFrame';
import { cardPropTypes } from './propTypes';

const formatDay = (intl, iso) => intl.formatDate(`${iso}T00:00:00Z`, { month: 'short', day: 'numeric', timeZone: 'UTC' });

const NumberCard = ({ stat, featured = false }) => {
  const intl = useIntl();
  const {
    value, unit, start, end,
  } = stat.data;
  const numeric = typeof value === 'number';
  let unitText = null;
  if (unit === 'days') {
    unitText = intl.formatMessage(messages.days, { count: value });
  } else if (unit) {
    unitText = unit;
  }
  return (
    <CardFrame stat={stat} featured={featured}>
      <p className="yir-number">
        {numeric ? <CountUp value={value} format={intl.formatNumber} /> : String(value)}
        {unitText && <span className="yir-number__unit">{unitText}</span>}
      </p>
      {start && end && (
        <p className="yir-card__meta">
          {intl.formatMessage(messages.streakRange, { start: formatDay(intl, start), end: formatDay(intl, end) })}
        </p>
      )}
    </CardFrame>
  );
};

NumberCard.propTypes = cardPropTypes;

export default NumberCard;
