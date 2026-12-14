import React from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';

import CardFrame from './CardFrame';
import { statPropType } from './propTypes';

// Labels like "2026-03" are shown as short month names; other labels as they are.
const formatLabel = (intl, label) => (/^\d{4}-\d{2}$/.test(label)
  ? intl.formatDate(`${label}-01T00:00:00Z`, { month: 'narrow', timeZone: 'UTC' })
  : label);

const BarsCard = ({ stat }) => {
  const intl = useIntl();
  const { labels = [], values = [], highlight_index: highlightIndex } = stat.data;
  const max = Math.max(...values, 1);
  return (
    <CardFrame stat={stat} wide>
      <div className="yir-bars" role="img" aria-label={stat.title}>
        {values.map((value, index) => (
          <div
            key={labels[index] || index}
            className={`yir-bar${index === highlightIndex ? ' yir-bar--highlight' : ''}`}
            style={{ height: `${(value / max) * 100}%` }}
            title={`${labels[index]}: ${intl.formatNumber(value)}`}
          />
        ))}
      </div>
      <div className="yir-bar-labels" aria-hidden>
        {labels.map((label) => <span key={label}>{formatLabel(intl, label)}</span>)}
      </div>
    </CardFrame>
  );
};

BarsCard.propTypes = { stat: statPropType.isRequired };

export default BarsCard;
