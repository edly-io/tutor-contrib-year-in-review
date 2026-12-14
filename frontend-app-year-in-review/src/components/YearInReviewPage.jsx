import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { AnimatePresence, m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Alert, Spinner } from '@openedx/paragon';

import messages from '../messages';
import useYearInReview from '../data/useYearInReview';
import { isEmbedded } from '../data/embed';
import { themeAnimations, themeToCssVars } from '../data/theme';
import { onMount, useAnimation, useAnimationLevel } from '../animations';
import {
  AnimationSlot, FooterSlot, HeaderSlot, HeroSlot, SectionSlot,
} from '../plugin-slots';
import { isStatEmpty } from './cards/registry';
import Hero, { pickHeadline } from './Hero';
import Section, { sectionTitle } from './Section';
import StoryView from './StoryView';
import ViewToggle, { initialView } from './ViewToggle';

/** Stats grouped by audience, in the order the audiences first appear (the API sorts stats). */
export function groupByAudience(stats) {
  const groups = new Map();
  stats.forEach((stat) => {
    const audience = stat.audience || 'learner';
    if (!groups.has(audience)) { groups.set(audience, []); }
    groups.get(audience).push(stat);
  });
  return [...groups.entries()];
}

/** The stats that get a card: empty ones (see `isStatEmpty`) are left out, so are empty sections. */
export const visibleStats = (stats = []) => stats.filter((stat) => !isStatEmpty(stat));

const Notice = ({ children }) => {
  const notice = useAnimation('notice');
  return (
    <m.div className="yir-notice" {...onMount(notice)} {...(notice.enabled ? { exit: 'hidden' } : {})}>
      {children}
    </m.div>
  );
};
Notice.propTypes = { children: PropTypes.node.isRequired };

const Review = ({ review, polling = false }) => {
  const intl = useIntl();
  const [view, setView] = useState(initialView);
  const stats = useMemo(() => visibleStats(review.stats), [review.stats]);
  const sections = useMemo(
    () => groupByAudience(stats).map(([audience, list]) => [audience, list, sectionTitle(intl, audience)]),
    [stats, intl],
  );
  const headline = useMemo(() => pickHeadline(stats), [stats]);
  const renderSection = ([audience, list]) => (
    <SectionSlot key={audience} audience={audience} stats={list}>
      <Section audience={audience} stats={list} />
    </SectionSlot>
  );

  return (
    <>
      <HeroSlot review={review} headline={headline}>
        <Hero review={review} headline={headline} />
      </HeroSlot>
      <div role="status" className="yir-status">
        <AnimatePresence>
          {polling && (
            <Notice key="pending">
              <Alert variant="light" className="mb-0">{intl.formatMessage(messages.pending)}</Alert>
            </Notice>
          )}
        </AnimatePresence>
      </div>
      {sections.length === 0 && !polling && (
        <p className="yir-empty">{intl.formatMessage(messages.empty, { year: review.year })}</p>
      )}
      {sections.length > 1 && <ViewToggle view={view} onChange={setView} />}
      {view === 'story' && sections.length > 1
        ? <StoryView sections={sections} renderSection={renderSection} />
        : <div className="yir-sections">{sections.map(renderSection)}</div>}
    </>
  );
};

Review.propTypes = {
  review: PropTypes.shape({
    year: PropTypes.number.isRequired,
    stats: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string })),
  }).isRequired,
  polling: PropTypes.bool,
};

/** Page root: theme variables, embedded layout and the motion level (as data attributes). */
const PageFrame = ({ embedded, style, children }) => (
  <div
    className={`year-in-review${embedded ? ' year-in-review--embedded' : ''}`}
    data-embedded={embedded ? 'true' : 'false'}
    data-animations={useAnimationLevel()}
    style={style}
  >
    {children}
  </div>
);
PageFrame.propTypes = {
  embedded: PropTypes.bool.isRequired,
  // eslint-disable-next-line react/forbid-prop-types
  style: PropTypes.object.isRequired,
  children: PropTypes.node.isRequired,
};

const YearInReviewPage = () => {
  const intl = useIntl();
  const embedded = useMemo(() => isEmbedded(), []);
  const { status, review, polling } = useYearInReview();
  const theme = review?.available ? review.theme : undefined;
  const style = useMemo(() => themeToCssVars(theme), [theme]);

  // Until the hero (and its h1) is shown, the page still has a top-level heading.
  const pageHeading = <h1 className="sr-only">{intl.formatMessage(messages.heroKicker)}</h1>;
  let content;
  if (status === 'loading') {
    content = (
      <div className="yir-loading">
        {pageHeading}
        <Spinner animation="border" variant="primary" screenReaderText={intl.formatMessage(messages.loading)} />
      </div>
    );
  } else if (status === 'error') {
    content = <>{pageHeading}<Alert variant="danger">{intl.formatMessage(messages.error)}</Alert></>;
  } else if (!review.available) {
    content = <>{pageHeading}<Alert variant="info">{intl.formatMessage(messages.unavailable)}</Alert></>;
  } else {
    content = <Review review={review} polling={polling} />;
  }

  return (
    <AnimationSlot level={themeAnimations(theme)}>
      <PageFrame embedded={embedded} style={style}>
        <HeaderSlot review={review} embedded={embedded} />
        <main id="main" className="yir-main" tabIndex={-1}>
          <div className="yir-container">{content}</div>
        </main>
        <FooterSlot review={review} embedded={embedded} />
      </PageFrame>
    </AnimationSlot>
  );
};

export default YearInReviewPage;
