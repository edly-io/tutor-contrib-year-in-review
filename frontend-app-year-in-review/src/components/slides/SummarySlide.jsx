import React from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Button } from '@openedx/paragon';
import { ArrowForward, Replay } from '@openedx/paragon/icons';

import messages from '../../messages';
import {
  ConfettiShower, TextReveal, onMount, useAnimation, withParent,
} from '../../animations';
import { summaryBackground } from '../../illustrations';
import { SummarySlot } from '../../plugin-slots';
import { lightSlideTone } from '../../data/theme';
import SlideFrame from '../../story/SlideFrame';
import Logo from '../Logo';
import { useReviewTitles } from '../ReviewContext';
import formatUnit from '../cards/units';

const summaryShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  unit: PropTypes.string,
  parts: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, value: PropTypes.number })),
});

/** A summary tile's value: its parts ("12 given · 8 received") when it has some, else value and unit. */
const SummaryValue = ({ summary }) => {
  const intl = useIntl();
  if (summary.parts?.length) {
    return (
      <span className="yir-summary__value yir-summary__value--parts">
        {summary.parts.map((part, index) => (
          // eslint-disable-next-line react/no-array-index-key
          <span key={index} className="yir-summary__part">
            {index > 0 && <span className="sr-only">, </span>}
            <span className="yir-summary__part-value">{intl.formatNumber(part.value)}</span>
            {part.label && <span className="yir-summary__part-label">{` ${part.label}`}</span>}
          </span>
        ))}
      </span>
    );
  }
  const unit = formatUnit(intl, summary.unit, summary.value);
  return (
    <span className="yir-summary__value">
      {typeof summary.value === 'number' ? intl.formatNumber(summary.value) : summary.value}
      {unit && <span className="yir-summary__unit">{unit}</span>}
    </span>
  );
};
SummaryValue.propTypes = { summary: summaryShape.isRequired };

/**
 * Summary content: logo, the year, one tile per stat `summary` (built-in and custom stats alike,
 * shown generically: value, unit, label) and a button to watch the story again. On a shared
 * review, a link to the visitor's own review instead of the thanks (sharing is in the story's
 * toolbar, see `ShareModal`).
 */
export const SummaryContent = ({
  review, summaries, replay = undefined, tone = 'light',
}) => {
  const intl = useIntl();
  const titles = useReviewTitles();
  const text = useAnimation('slideText');
  const item = useAnimation('slideItem');
  const list = useAnimation('summaryList');
  const tile = useAnimation('summaryItem');
  return (
    <m.div className="yir-slide__body yir-summary" {...onMount(text)}>
      <m.div className="yir-slide__top" {...withParent(item)}>
        <Logo theme={review.theme} branding={review.branding} tone={tone} />
      </m.div>
      <div className="yir-summary__head">
        <m.p className="yir-summary__year" aria-hidden="true" {...withParent(item)}>{review.year}</m.p>
        <TextReveal as="h2" className="yir-slide__title" text={titles.summary(review.year)} />
      </div>
      {summaries.length > 0 && (
        <m.ul className="yir-summary__list" {...onMount(list)}>
          {summaries.map((summary) => (
            <m.li key={summary.id} className="yir-summary__item" data-stat-id={summary.id} {...withParent(tile)}>
              <span className="yir-summary__label">{summary.label}</span>
              <SummaryValue summary={summary} />
            </m.li>
          ))}
        </m.ul>
      )}
      <m.div className="yir-summary__footer" {...withParent(item)}>
        {titles.isPublic ? (
          <div className="yir-summary__cta">
            <p className="yir-summary__thanks">{intl.formatMessage(messages.publicCtaLead, { year: review.year })}</p>
            <Button
              as={Link}
              to="/"
              data-yir-control
              variant={tone === 'light' ? 'primary' : 'inverse-primary'}
              iconAfter={ArrowForward}
            >
              {intl.formatMessage(messages.publicCta)}
            </Button>
          </div>
        ) : (
          <p className="yir-summary__thanks">{intl.formatMessage(messages.summaryThanks, { year: review.year })}</p>
        )}
        {replay && (
          <Button
            data-yir-control
            variant={titles.isPublic ? `${tone === 'light' ? '' : 'inverse-'}outline-primary` : `${tone === 'light' ? '' : 'inverse-'}primary`}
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
    branding: PropTypes.shape({ platform_name: PropTypes.string, logo_url: PropTypes.string }),
  }).isRequired,
  summaries: PropTypes.arrayOf(summaryShape).isRequired,
  replay: PropTypes.func,
  tone: PropTypes.oneOf(['dark', 'light']),
};

/**
 * Last slide: the celebration illustration, the summary (in the summary slot) and a confetti shower
 * each time it opens (full motion only; "Watch again" and coming back open it again).
 */
const SummarySlide = ({
  review, stats, summaries, replay = undefined, visit = 0,
}) => {
  const tone = lightSlideTone(review.theme);
  return (
    <SlideFrame kind="summary" tone={tone} background={summaryBackground()}>
      <SummarySlot review={review} stats={stats} summaries={summaries} replay={replay}>
        <SummaryContent review={review} summaries={summaries} replay={replay} tone={tone} />
      </SummarySlot>
      {/* A new shower each time the slide is shown, also when it comes back before it has left. */}
      <ConfettiShower key={visit} seed={`summary-${review.year}`} />
    </SlideFrame>
  );
};

SummarySlide.propTypes = {
  review: SummaryContent.propTypes.review,
  stats: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string })).isRequired,
  summaries: PropTypes.arrayOf(summaryShape).isRequired,
  replay: PropTypes.func,
  /** Changes each time the story moves (see Story): restarts the confetti. */
  visit: PropTypes.number,
};

export default SummarySlide;
