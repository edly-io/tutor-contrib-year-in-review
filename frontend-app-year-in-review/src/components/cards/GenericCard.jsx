import React from 'react';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';

import { CountUp, useAnimation, withParent } from '../../animations';
import formatUnit from './units';
import { cardPropTypes } from './propTypes';

/** Fallback for stat types this MFE has no card for: shows `value` (with `unit`) and `label`. */
const GenericCard = ({ stat }) => {
  const intl = useIntl();
  const item = useAnimation('slideItem');
  const valueMotion = useAnimation('slideValue');
  const { value, unit, label } = stat.data;
  const unitText = formatUnit(intl, unit, value);
  return (
    <m.div className="yir-stat yir-stat--generic" {...withParent(item)}>
      {value !== undefined && value !== null && (
        <m.p className="yir-stat__value" {...withParent(valueMotion)}>
          {typeof value === 'number' ? <CountUp value={value} format={intl.formatNumber} /> : String(value)}
          {unitText && <span className="yir-stat__unit">{unitText}</span>}
        </m.p>
      )}
      {typeof label === 'string' && label && <p className="yir-stat__meta">{label}</p>}
    </m.div>
  );
};

GenericCard.propTypes = cardPropTypes;

export default GenericCard;
