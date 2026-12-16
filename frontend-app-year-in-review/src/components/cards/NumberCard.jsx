import React from 'react';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../../messages';
import { CountUp, useAnimation, withParent } from '../../animations';
import formatUnit from './units';
import { cardPropTypes } from './propTypes';

const formatDay = (intl, iso) => intl.formatDate(`${iso}T00:00:00Z`, { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** A big number (counting up) with its unit, and the dates of a streak (`start`, `end`). */
const NumberCard = ({ stat }) => {
  const intl = useIntl();
  const item = useAnimation('slideItem');
  const valueMotion = useAnimation('slideValue');
  const {
    value, unit, start, end,
  } = stat.data;
  const unitText = formatUnit(intl, unit, value);
  return (
    <m.div className="yir-stat yir-stat--number" {...withParent(item)}>
      <m.p className="yir-stat__value" {...withParent(valueMotion)}>
        {typeof value === 'number' ? <CountUp value={value} format={intl.formatNumber} /> : String(value)}
        {unitText && <span className="yir-stat__unit">{unitText}</span>}
      </m.p>
      {start && end && (
        <p className="yir-stat__meta">
          {intl.formatMessage(messages.streakRange, { start: formatDay(intl, start), end: formatDay(intl, end) })}
        </p>
      )}
    </m.div>
  );
};

NumberCard.propTypes = cardPropTypes;

export default NumberCard;
