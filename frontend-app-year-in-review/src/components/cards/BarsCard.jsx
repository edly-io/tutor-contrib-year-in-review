import React from 'react';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../../messages';
import { onView, useAnimation, withParent } from '../../animations';
import CardFrame from './CardFrame';
import { cardPropTypes } from './propTypes';

const isMonth = (label) => /^\d{4}-\d{2}$/.test(label);

// Labels like "2026-03" are shown as month names; other labels as they are.
export const formatLabel = (intl, label, month = 'narrow') => (isMonth(String(label))
  ? intl.formatDate(`${label}-01T00:00:00Z`, { month, timeZone: 'UTC' })
  : String(label));

/**
 * Bars that grow from the baseline. The chart itself is decorative (`aria-hidden`); a visually
 * hidden table carries the same numbers for assistive technology.
 */
const BarsCard = ({ stat, featured = false }) => {
  const intl = useIntl();
  const bars = useAnimation('bars');
  const bar = useAnimation('bar');
  const { labels = [], values = [], highlight_index: highlightIndex } = stat.data;
  const max = Math.max(...values, 1);
  const peak = Number.isInteger(highlightIndex) && values[highlightIndex] !== undefined ? highlightIndex : null;

  return (
    <CardFrame stat={stat} featured={featured} wide>
      <div className="yir-bars-chart" aria-hidden="true">
        <m.div className="yir-bars" {...onView(bars, { amount: 0.4 })}>
          {values.map((value, index) => (
            <div
              // eslint-disable-next-line react/no-array-index-key
              key={index}
              className="yir-bars__slot"
              title={`${formatLabel(intl, labels[index] ?? '', 'long')}: ${intl.formatNumber(value)}`}
            >
              <m.div
                className={`yir-bar${index === peak ? ' yir-bar--highlight' : ''}`}
                style={{ height: `${(value / max) * 100}%` }}
                {...withParent(bar)}
              />
            </div>
          ))}
        </m.div>
        <div className="yir-bars__labels">
          {/* eslint-disable-next-line react/no-array-index-key */}
          {values.map((_, index) => <span key={index}>{formatLabel(intl, labels[index] ?? '')}</span>)}
        </div>
      </div>
      <table className="sr-only">
        <caption>{stat.title}</caption>
        <thead>
          <tr>
            <th scope="col">{intl.formatMessage(messages.chartPeriod)}</th>
            <th scope="col">{intl.formatMessage(messages.chartCount)}</th>
          </tr>
        </thead>
        <tbody>
          {values.map((value, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <tr key={index}>
              <th scope="row">{formatLabel(intl, labels[index] ?? '', 'long')}</th>
              <td>{intl.formatNumber(value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {peak !== null && (
        <p className="yir-card__meta">
          {intl.formatMessage(messages.chartPeak, {
            label: formatLabel(intl, labels[peak] ?? '', 'long'),
            count: intl.formatNumber(values[peak]),
          })}
        </p>
      )}
    </CardFrame>
  );
};

BarsCard.propTypes = cardPropTypes;

export default BarsCard;
