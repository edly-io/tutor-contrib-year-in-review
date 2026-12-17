import React from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Icon } from '@openedx/paragon';

import messages from '../../messages';
import {
  TextReveal, onMount, useAnimation, withParent,
} from '../../animations';
import { resolveBackground } from '../../illustrations';
import { StatCardSlot } from '../../plugin-slots';
import SlideFrame from '../../story/SlideFrame';
import { getCardComponent } from '../cards/registry';
import { getStatIcon } from '../cards/icons';
import { statPropType } from '../cards/propTypes';

export const AUDIENCE_TITLES = {
  learner: messages.audienceLearner,
  author: messages.audienceAuthor,
};

export const audienceTitle = (intl, audience) => intl.formatMessage(
  AUDIENCE_TITLES[audience || 'learner'] || messages.audienceOther,
);

/**
 * A stat slide's content: kicker (audience and position), the title revealed word by word, the
 * description and the stat's card from the registry (value, chart, chips...).
 */
export const StatContent = ({ stat, index, total }) => {
  const intl = useIntl();
  const text = useAnimation('slideText');
  const item = useAnimation('slideItem');
  const Card = getCardComponent(stat);
  return (
    <m.div className="yir-slide__body yir-slide__body--counted" {...onMount(text)}>
      <div className="yir-slide__text">
        <m.p className="yir-slide__kicker" {...withParent(item)}>
          <Icon src={getStatIcon(stat)} className="yir-slide__kicker-icon" />
          <span>{audienceTitle(intl, stat.audience)}</span>
        </m.p>
        <TextReveal as="h2" className="yir-slide__title" text={stat.title || ''} />
        {stat.description && (
          <m.p className="yir-slide__description" {...withParent(item)}>{stat.description}</m.p>
        )}
        <Card stat={stat} />
      </div>
      {/* Position in the story, always in the bottom inline-end corner of the slide. */}
      <m.span className="yir-slide__count" {...withParent(item)}>
        {intl.formatMessage(messages.statPosition, { index: index + 1, total })}
      </m.span>
    </m.div>
  );
};

StatContent.propTypes = {
  stat: statPropType.isRequired,
  index: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
};

/** One stat's slide: its background (picture or illustration) and its content, in the stat card slot. */
const StatSlide = ({ stat, index, total }) => (
  <SlideFrame kind="stat" tone="dark" background={resolveBackground(stat)} hue={index % 3}>
    <StatCardSlot stat={stat} index={index} total={total}>
      <StatContent stat={stat} index={index} total={total} />
    </StatCardSlot>
  </SlideFrame>
);

StatSlide.propTypes = StatContent.propTypes;

export default StatSlide;
