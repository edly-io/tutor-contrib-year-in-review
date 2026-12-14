import React from 'react';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../../messages';
import {
  CountUp, onView, useAnimation, withParent,
} from '../../animations';
import CardFrame from './CardFrame';
import { cardPropTypes } from './propTypes';

/** A count and its items as chips that pop in one after the other. */
const ListCard = ({ stat, featured = false }) => {
  const intl = useIntl();
  const list = useAnimation('list');
  const chip = useAnimation('chip');
  const { value, items = [] } = stat.data;
  const count = typeof value === 'number' ? value : items.length;
  const more = count - items.length;
  return (
    <CardFrame stat={stat} featured={featured}>
      <p className="yir-number">
        <CountUp value={count} format={intl.formatNumber} />
      </p>
      {items.length > 0 && (
        <m.ul className="yir-chips" {...onView(list, { amount: 0.3 })}>
          {items.map((item, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <m.li key={`${item.id || item.label}-${index}`} className="yir-chip" {...withParent(chip)}>
              {item.label}
            </m.li>
          ))}
        </m.ul>
      )}
      {more > 0 && <p className="yir-card__meta">{intl.formatMessage(messages.andMore, { count: more })}</p>}
    </CardFrame>
  );
};

ListCard.propTypes = cardPropTypes;

export default ListCard;
