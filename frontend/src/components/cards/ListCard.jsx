import React from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../../messages';
import CardFrame from './CardFrame';
import { statPropType } from './propTypes';

const ListCard = ({ stat }) => {
  const intl = useIntl();
  const { value, items = [] } = stat.data;
  const more = value - items.length;
  return (
    <CardFrame stat={stat}>
      <div className="yir-number">{intl.formatNumber(value)}</div>
      <ul className="list-unstyled mt-2 mb-0">
        {items.map((item) => <li key={item.id || item.label}>{item.label}</li>)}
      </ul>
      {more > 0 && <div className="small text-muted">{intl.formatMessage(messages.andMore, { count: more })}</div>}
    </CardFrame>
  );
};

ListCard.propTypes = { stat: statPropType.isRequired };

export default ListCard;
