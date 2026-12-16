import React from 'react';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';

import { CountUp, useAnimation, withParent } from '../../animations';
import { cardPropTypes } from './propTypes';

export const MAX_PARTS = 3;

/** The numeric parts of a pair stat (`data.values`: `[{ label, value }]`), at most MAX_PARTS. */
export function pairParts(data) {
  const values = Array.isArray(data?.values) ? data.values : [];
  return values
    .filter((part) => part && typeof part === 'object' && typeof part.value === 'number' && Number.isFinite(part.value))
    .slice(0, MAX_PARTS)
    .map((part) => ({ label: typeof part.label === 'string' ? part.label : '', value: part.value }));
}

/**
 * Two or three numbers side by side ("12 given · 8 received"), each counting up with its label,
 * an animated divider between them and a bar showing each part's share of the largest one.
 * A list for assistive tech: each item reads "12 given"; the divider and bars are decorative.
 */
const PairCard = ({ stat }) => {
  const intl = useIntl();
  const item = useAnimation('slideItem');
  const list = useAnimation('pair');
  const part = useAnimation('pairPart');
  const divider = useAnimation('pairDivider');
  const bar = useAnimation('pairBar');
  const parts = pairParts(stat.data);
  const max = Math.max(...parts.map((p) => Math.abs(p.value)), 0);
  return (
    <m.div className="yir-stat yir-stat--pair" {...withParent(item)}>
      <m.ul className="yir-pair" data-parts={parts.length} {...withParent(list)}>
        {parts.map((entry, index) => (
          // eslint-disable-next-line react/no-array-index-key
          <m.li key={index} className="yir-pair__part" data-part={index} {...withParent(part)}>
            {index > 0 && <m.span className="yir-pair__divider" aria-hidden="true" {...withParent(divider)} />}
            <span className="yir-pair__value">
              <CountUp value={entry.value} format={intl.formatNumber} />
            </span>
            <span className="yir-pair__label">{entry.label}</span>
            <span className="yir-pair__track" aria-hidden="true">
              <m.span
                className="yir-pair__bar"
                style={{ width: `${max ? Math.max(4, Math.round((Math.abs(entry.value) / max) * 100)) : 0}%` }}
                {...withParent(bar)}
              />
            </span>
          </m.li>
        ))}
      </m.ul>
    </m.div>
  );
};

PairCard.propTypes = cardPropTypes;

export default PairCard;
