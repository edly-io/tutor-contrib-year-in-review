import React, { useContext } from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';
import { AppContext } from '@edx/frontend-platform/react';

import messages from '../messages';
import {
  Confetti, CountUp, onMount, useAnimation, withParent,
} from '../animations';

/**
 * The stat shown big in the hero: the first one (in API order) with a positive numeric `value`.
 * Charts (bars, heatmap) are left to their cards.
 */
export function pickHeadline(stats) {
  return stats.find((stat) => !['bars', 'heatmap'].includes(stat.type)
    && typeof stat.data?.value === 'number' && stat.data.value > 0) || null;
}

/**
 * Hero banner: brand gradient (theme `primary` -> `accent`), optional hero image and logo, the
 * title with the year counting up, a greeting with the user's name and the headline stat.
 */
const Hero = ({ review, headline = null }) => {
  const intl = useIntl();
  const { authenticatedUser, config } = useContext(AppContext);
  const hero = useAnimation('hero');
  const item = useAnimation('heroItem');
  const image = useAnimation('heroImage');
  const year = useAnimation('heroYear');
  const headlineMotion = useAnimation('heroHeadline');

  const theme = review.theme || {};
  const logoUrl = theme.logo_url || config?.LOGO_WHITE_URL;
  const siteName = config?.SITE_NAME || ''; // the logo's text alternative
  const name = authenticatedUser?.name || authenticatedUser?.username;
  const yearFrom = review.year + (Number.isFinite(year.options.from) ? year.options.from : 0);

  return (
    <m.div className="yir-hero" data-testid="yir-hero" {...onMount(hero)}>
      <div className="yir-hero__backdrop" aria-hidden="true">
        {theme.hero_image_url && (
          <span className="yir-hero__image-tint">
            <m.img className="yir-hero__image" src={theme.hero_image_url} alt="" {...withParent(image)} />
          </span>
        )}
        <m.span className="yir-hero__orb yir-hero__orb--one" {...withParent(image)} />
        <m.span className="yir-hero__orb yir-hero__orb--two" {...withParent(image)} />
      </div>
      <div className="yir-hero__content">
        <div className="yir-hero__intro">
          {logoUrl && (
            <m.img
              className="yir-hero__logo"
              src={logoUrl}
              alt={siteName}
              {...withParent(item)}
            />
          )}
          <m.p className="yir-hero__kicker" {...withParent(item)}>{intl.formatMessage(messages.heroKicker)}</m.p>
          <m.h1 className="yir-hero__title" {...withParent(item)}>
            {intl.formatMessage(messages.pageTitle, {
              year: <CountUp key="year" value={review.year} from={yearFrom} animation="heroYear" className="yir-hero__year" />,
            })}
          </m.h1>
          <m.p className="yir-hero__greeting" {...withParent(item)}>
            {name
              ? intl.formatMessage(messages.heroGreeting, { name })
              : intl.formatMessage(messages.heroGreetingAnonymous)}
          </m.p>
        </div>
        {headline && (
          <m.div
            className="yir-hero__headline"
            role="group"
            aria-label={intl.formatMessage(messages.heroHeadlineLabel)}
            {...withParent(headlineMotion)}
          >
            <span className="yir-hero__headline-value">
              <CountUp value={headline.data.value} format={intl.formatNumber} />
            </span>
            <span className="yir-hero__headline-title">{headline.title}</span>
            <Confetti seed={`hero-${headline.id}`} />
          </m.div>
        )}
      </div>
    </m.div>
  );
};

Hero.propTypes = {
  review: PropTypes.shape({
    year: PropTypes.number.isRequired,
    theme: PropTypes.shape({ logo_url: PropTypes.string, hero_image_url: PropTypes.string }),
  }).isRequired,
  headline: PropTypes.shape({
    id: PropTypes.string,
    title: PropTypes.string,
    // eslint-disable-next-line react/forbid-prop-types
    data: PropTypes.object,
  }),
};

export default Hero;
