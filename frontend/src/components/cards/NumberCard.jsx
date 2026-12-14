import React from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../../messages';
import CardFrame from './CardFrame';
import { statPropType } from './propTypes';

const formatDay = (intl, iso) => intl.formatDate(`${iso}T00:00:00Z`, { month: 'short', day: 'numeric', timeZone: 'UTC' });

const NumberCard = ({ stat }) => {
  const intl = useIntl();
  const { value, unit, start, end } = stat.data;
  return (
    <CardFrame stat={stat}>
      <div className="yir-number">
        {intl.formatNumber(value)}
        {unit === 'days' && <span className="h4 ml-2">{intl.formatMessage(messages.days, { count: value })}</span>}
      </div>
      {start && end && (
        <div className="small text-muted">
          {intl.formatMessage(messages.streakRange, { start: formatDay(intl, start), end: formatDay(intl, end) })}
        </div>
      )}
    </CardFrame>
  );
};

NumberCard.propTypes = { stat: statPropType.isRequired };

export default NumberCard;
