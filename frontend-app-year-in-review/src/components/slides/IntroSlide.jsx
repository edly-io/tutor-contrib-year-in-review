import React, { useContext } from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';
import { AppContext } from '@edx/frontend-platform/react';

import messages from '../../messages';
import {
  CountUp, onMount, useAnimation, withParent,
} from '../../animations';
import { introBackground } from '../../illustrations';
import { HeroSlot } from '../../plugin-slots';
import SlideFrame from '../../story/SlideFrame';
import Logo from '../Logo';
import { useReviewTitles } from '../ReviewContext';

/** The first stat (in API order) with a positive numeric `value`, or null (a hero slot prop). */
export function pickHeadline(stats) {
  return stats.find((stat) => !['bars', 'heatmap'].includes(stat.type)
    && typeof stat.data?.value === 'number' && stat.data.value > 0) || null;
}

/** Intro content: the platform logo (on a plate), the year (counting up), a greeting and how to move on. */
export const IntroContent = ({ review, empty = false }) => {
  const intl = useIntl();
  const { authenticatedUser } = useContext(AppContext);
  const titles = useReviewTitles();
  const text = useAnimation('slideText');
  const item = useAnimation('slideItem');
  const value = useAnimation('slideValue');
  const year = useAnimation('introYear');
  // A shared review names its owner (first name only), never the visitor.
  const name = titles.isPublic ? titles.ownerName : (authenticatedUser?.name || authenticatedUser?.username);
  let greeting;
  if (titles.isPublic) {
    greeting = name
      ? intl.formatMessage(messages.publicIntroGreeting, { name })
      : intl.formatMessage(messages.publicIntroGreetingAnonymous);
  } else {
    greeting = name
      ? intl.formatMessage(messages.introGreeting, { name })
      : intl.formatMessage(messages.introGreetingAnonymous);
  }
  const yearFrom = review.year + (Number.isFinite(year.options.from) ? year.options.from : 0);

  return (
    <m.div className="yir-slide__body yir-intro" {...onMount(text)}>
      <m.div className="yir-slide__top" {...withParent(item)}>
        {/* On a plate: readable over the art whatever the logo's colors. */}
        <Logo theme={review.theme} branding={review.branding} plate className="yir-logo--hero" />
      </m.div>
      <div className="yir-slide__text">
        <h1 className="yir-intro__title">
          <span className="sr-only">{titles.page(review.year)}</span>
          <m.span className="yir-intro__kicker" aria-hidden="true" {...withParent(item)}>
            {titles.kicker()}
          </m.span>
          <m.span className="yir-intro__year" aria-hidden="true" {...withParent(value)}>
            <CountUp value={review.year} from={yearFrom} animation="introYear" />
          </m.span>
        </h1>
        <m.p className="yir-intro__greeting" {...withParent(item)}>{greeting}</m.p>
        <m.p className={empty ? 'yir-intro__empty' : 'yir-intro__hint'} {...withParent(item)}>
          {empty
            ? intl.formatMessage(messages.empty, { year: review.year })
            : intl.formatMessage(messages.introHint)}
        </m.p>
      </div>
    </m.div>
  );
};

IntroContent.propTypes = {
  review: PropTypes.shape({
    year: PropTypes.number.isRequired,
    theme: PropTypes.shape({ logo_url: PropTypes.string }),
    branding: PropTypes.shape({ platform_name: PropTypes.string, logo_url: PropTypes.string }),
  }).isRequired,
  empty: PropTypes.bool,
};

/** First slide: the classroom illustration (or the theme's hero image) and the intro content. */
const IntroSlide = ({ review, stats, empty = false }) => (
  <SlideFrame kind="intro" tone="dark" background={introBackground(review.theme)}>
    <HeroSlot review={review} stats={stats} headline={pickHeadline(stats)}>
      <IntroContent review={review} empty={empty} />
    </HeroSlot>
  </SlideFrame>
);

IntroSlide.propTypes = {
  review: IntroContent.propTypes.review,
  stats: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string })).isRequired,
  empty: PropTypes.bool,
};

export default IntroSlide;
