import React from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Button } from '@openedx/paragon';
import { Replay } from '@openedx/paragon/icons';

import messages from '../../messages';
import {
  TextReveal, onMount, useAnimation, withParent,
} from '../../animations';
import { summaryBackground } from '../../illustrations';
import { SummarySlot } from '../../plugin-slots';
import { lightSlideTone } from '../../data/theme';
import SlideFrame from '../../story/SlideFrame';
import Logo from '../Logo';
import formatUnit from '../cards/units';

const summaryShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  unit: PropTypes.string,
});

/**
 * Summary content: logo, the year, one tile per stat `summary` (built-in and custom stats alike,
 * shown generically: value, unit, label) and a button to watch the story again.
 */
export const SummaryContent = ({
  review, summaries, replay = undefined, tone = 'light',
}) => {
  const intl = useIntl();
  const text = useAnimation('slideText');
  const item = useAnimation('slideItem');
  const list = useAnimation('summaryList');
  const tile = useAnimation('summaryItem');
  return (
    <m.div className="yir-slide__body yir-summary" {...onMount(text)}>
      <m.div className="yir-slide__top" {...withParent(item)}>
        <Logo theme={review.theme} tone={tone} />
      </m.div>
      <div className="yir-summary__head">
        <m.p className="yir-summary__year" aria-hidden="true" {...withParent(item)}>{review.year}</m.p>
        <TextReveal as="h2" className="yir-slide__title" text={intl.formatMessage(messages.summaryTitle, { year: review.year })} />
      </div>
      {summaries.length > 0 && (
        <m.ul className="yir-summary__list" {...onMount(list)}>
          {summaries.map((summary) => {
            const unit = formatUnit(intl, summary.unit, summary.value);
            return (
              <m.li key={summary.id} className="yir-summary__item" data-stat-id={summary.id} {...withParent(tile)}>
                <span className="yir-summary__label">{summary.label}</span>
                <span className="yir-summary__value">
                  {typeof summary.value === 'number' ? intl.formatNumber(summary.value) : summary.value}
                  {unit && <span className="yir-summary__unit">{unit}</span>}
                </span>
              </m.li>
            );
          })}
        </m.ul>
      )}
      <m.div className="yir-summary__footer" {...withParent(item)}>
        <p className="yir-summary__thanks">{intl.formatMessage(messages.summaryThanks, { year: review.year })}</p>
        {replay && (
          <Button
            data-yir-control
            variant={tone === 'light' ? 'primary' : 'inverse-primary'}
            iconBefore={Replay}
            onClick={replay}
          >
            {intl.formatMessage(messages.storyReplay)}
          </Button>
        )}
      </m.div>
    </m.div>
  );
};

SummaryContent.propTypes = {
  review: PropTypes.shape({
    year: PropTypes.number.isRequired,
    theme: PropTypes.shape({ logo_url: PropTypes.string }),
  }).isRequired,
  summaries: PropTypes.arrayOf(summaryShape).isRequired,
  replay: PropTypes.func,
  tone: PropTypes.oneOf(['dark', 'light']),
};

/** Last slide: the celebration illustration and the summary, in the summary slot. */
const SummarySlide = ({
  review, stats, summaries, replay = undefined,
}) => {
  const tone = lightSlideTone(review.theme);
  return (
    <SlideFrame kind="summary" tone={tone} background={summaryBackground()}>
      <SummarySlot review={review} stats={stats} summaries={summaries} replay={replay}>
        <SummaryContent review={review} summaries={summaries} replay={replay} tone={tone} />
      </SummarySlot>
    </SlideFrame>
  );
};

SummarySlide.propTypes = {
  review: SummaryContent.propTypes.review,
  stats: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string })).isRequired,
  summaries: PropTypes.arrayOf(summaryShape).isRequired,
  replay: PropTypes.func,
};

export default SummarySlide;
