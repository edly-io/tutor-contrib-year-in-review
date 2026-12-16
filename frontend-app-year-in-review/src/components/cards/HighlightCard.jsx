import React from 'react';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';

import {
  Confetti, CountUp, useAnimation, withParent,
} from '../../animations';
import { cardPropTypes } from './propTypes';

/** A badge-like value (number or text) and its label, with a confetti burst. */
const HighlightCard = ({ stat }) => {
  const intl = useIntl();
  const item = useAnimation('slideItem');
  const valueMotion = useAnimation('slideValue');
  const { value, label } = stat.data;
  return (
    <m.div className="yir-stat yir-stat--highlight" {...withParent(item)}>
      <m.p className="yir-stat__value" {...withParent(valueMotion)}>
        {typeof value === 'number' ? <CountUp value={value} format={intl.formatNumber} /> : String(value ?? '')}
      </m.p>
      {label && <p className="yir-stat__meta">{label}</p>}
      <Confetti seed={stat.id} />
    </m.div>
  );
};

HighlightCard.propTypes = cardPropTypes;

export default HighlightCard;
