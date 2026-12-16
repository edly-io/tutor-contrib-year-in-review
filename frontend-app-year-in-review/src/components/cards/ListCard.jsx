import React from 'react';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../../messages';
import {
  CountUp, onMount, useAnimation, withParent,
} from '../../animations';
import { cardPropTypes } from './propTypes';

/** Most chips shown; the rest are counted in "and N more", so the slide never overflows. */
export const MAX_CHIPS = 6;

/** A count and its items as chips that pop in one after the other. */
const ListCard = ({ stat }) => {
  const intl = useIntl();
  const item = useAnimation('slideItem');
  const valueMotion = useAnimation('slideValue');
  const list = useAnimation('list');
  const chip = useAnimation('chip');
  const { value, items = [] } = stat.data;
  const count = typeof value === 'number' ? value : items.length;
  const shown = items.slice(0, MAX_CHIPS);
  const more = count - shown.length;
  return (
    <m.div className="yir-stat yir-stat--list" {...withParent(item)}>
      <m.p className="yir-stat__value" {...withParent(valueMotion)}>
        <CountUp value={count} format={intl.formatNumber} />
      </m.p>
      {shown.length > 0 && (
        <m.ul className="yir-chips" {...onMount(list)}>
          {shown.map((entry, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <m.li key={`${entry.id || entry.label}-${index}`} className="yir-chip" {...withParent(chip)}>
              {entry.label}
            </m.li>
          ))}
        </m.ul>
      )}
      {more > 0 && <p className="yir-stat__meta">{intl.formatMessage(messages.andMore, { count: more })}</p>}
    </m.div>
  );
};

ListCard.propTypes = cardPropTypes;

export default ListCard;
