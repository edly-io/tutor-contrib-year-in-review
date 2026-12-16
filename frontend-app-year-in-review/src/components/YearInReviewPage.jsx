import React, { useCallback, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { AnimatePresence, m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Alert, Spinner } from '@openedx/paragon';

import messages from '../messages';
import useYearInReview from '../data/useYearInReview';
import { isEmbedded } from '../data/embed';
import { buildSlides, collectSummaries } from '../data/slides';
import { lightSlideTone, themeAnimations, themeToCssVars } from '../data/theme';
import { onMount, useAnimation, useAnimationLevel } from '../animations';
import {
  introBackground, preloadIllustration, resolveBackground, summaryBackground,
} from '../illustrations';
import {
  AnimationSlot, FooterSlot, HeaderSlot, StartSlot,
} from '../plugin-slots';
import Story from '../story/Story';
import {
  pickTrack, readSoundPreference, soundStartsOn, useMusicElement,
} from '../music';
import { useAutoplayGate } from '../music/autoplay';
import { isStatEmpty } from './cards/registry';
import StartGate from './StartGate';
import IntroSlide from './slides/IntroSlide';
import StatSlide from './slides/StatSlide';
import SummarySlide from './slides/SummarySlide';

/** The stats that get a slide: empty ones (see `isStatEmpty`) are left out. */
export const visibleStats = (stats = []) => stats.filter((stat) => !isStatEmpty(stat));

const backgroundOf = (slide, theme) => {
  if (slide.kind === 'intro') { return introBackground(theme); }
  if (slide.kind === 'summary') { return summaryBackground(); }
  return resolveBackground(slide.stat);
};

const PendingNotice = ({ polling }) => {
  const intl = useIntl();
  const notice = useAnimation('notice');
  return (
    <div role="status" className="yir-status">
      <AnimatePresence>
        {polling && (
          <m.p key="pending" className="yir-notice" {...onMount(notice)} {...(notice.enabled ? { exit: 'hidden' } : {})}>
            {intl.formatMessage(messages.pending)}
          </m.p>
        )}
      </AnimatePresence>
    </div>
  );
};
PendingNotice.propTypes = { polling: PropTypes.bool.isRequired };

/**
 * The story: intro, one slide per stat that has something to show, summary.
 *
 * With music that should start by itself, the story waits until the browser says whether it may
 * play sound (`useAutoplayGate`): if it may, the story starts with the music; if not, the start
 * screen asks the user to press play, and the story starts (from its first slide) with that press.
 */
const Review = ({ review, polling = false }) => {
  const intl = useIntl();
  const level = useAnimationLevel();
  const stats = useMemo(() => visibleStats(review.stats), [review.stats]);
  const summaryTone = lightSlideTone(review.theme);
  const slides = useMemo(() => buildSlides(stats, { summaryTone }), [stats, summaryTone]);
  const summaries = useMemo(() => collectSummaries(stats), [stats]);
  const empty = stats.length === 0 && !polling;
  // Picked once per visit: a poll (new review object) must not switch tracks.
  const musicSetting = JSON.stringify(review.theme?.music ?? null);
  const music = useMemo(() => pickTrack(JSON.parse(musicSetting)), [musicSetting]);
  const [preference] = useState(readSoundPreference);
  const audio = useMusicElement(music);
  const gate = useAutoplayGate({ audio, needed: Boolean(music) && soundStartsOn(level === 'full', preference) });
  const start = () => {
    gate.start();
    // The button goes away: keep the focus in the page, outside the story (it would pause it).
    const main = document.getElementById('main');
    if (main) { main.focus({ preventScroll: true }); }
  };

  const slideTitle = useCallback((slide) => {
    if (slide.kind === 'intro') { return intl.formatMessage(messages.pageTitle, { year: review.year }); }
    if (slide.kind === 'summary') { return intl.formatMessage(messages.summaryTitle, { year: review.year }); }
    return slide.stat.title || slide.stat.id;
  }, [intl, review.year]);

  const preload = useCallback((slide) => {
    if (!slide) { return; }
    const background = backgroundOf(slide, review.theme);
    if (background.image) {
      const image = new Image();
      image.src = background.image;
    }
    preloadIllustration(background.illustration);
  }, [review.theme]);

  const renderSlide = (slide, { replay, visit }) => {
    if (slide.kind === 'intro') { return <IntroSlide review={review} stats={stats} empty={empty} />; }
    if (slide.kind === 'summary') {
      return <SummarySlide review={review} stats={stats} summaries={summaries} replay={replay} visit={visit} />;
    }
    return <StatSlide stat={slide.stat} index={slide.position} total={stats.length} />;
  };

  return (
    <>
      {gate.phase === 'deciding' && (
        // While the browser is asked: the intro's background only, so nothing flashes.
        <div className="yir-slide yir-slide--intro yir-start-pending" aria-busy="true" data-testid="start-pending" />
      )}
      {gate.phase === 'story' && (
        <Story
          slides={slides}
          renderSlide={renderSlide}
          slideTitle={slideTitle}
          onShow={preload}
          notice={<PendingNotice polling={polling} />}
          music={gate.silent ? null : music}
          audio={audio}
          startedByPress={gate.pressed}
        />
      )}
      <AnimatePresence>
        {gate.phase === 'gate' && (
          <StartSlot key="start" review={review} start={start}>
            <StartGate review={review} start={start} />
          </StartSlot>
        )}
      </AnimatePresence>
    </>
  );
};

Review.propTypes = {
  review: PropTypes.shape({
    year: PropTypes.number.isRequired,
    stats: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string })),
    // eslint-disable-next-line react/forbid-prop-types
    theme: PropTypes.object,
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

/**
 * The page: on its own, the site header, the story stage (a portrait card on large screens, the
 * full width on phones) and the footer below; in an iframe, only the story, filling the frame.
 */
const YearInReviewPage = () => {
  const intl = useIntl();
  const embedded = useMemo(() => isEmbedded(), []);
  const { status, review, polling } = useYearInReview();
  const theme = review?.available ? review.theme : undefined;
  const style = useMemo(() => themeToCssVars(theme), [theme]);

  // Until the intro (and its h1) is shown, the page still has a top-level heading.
  const pageHeading = <h1 className="sr-only">{intl.formatMessage(messages.introKicker)}</h1>;
  let content;
  if (status === 'loading') {
    content = (
      <div className="yir-stage yir-stage--loading">
        {pageHeading}
        <Spinner animation="border" variant="light" screenReaderText={intl.formatMessage(messages.loading)} />
      </div>
    );
  } else if (status === 'error' || !review.available) {
    content = (
      <div className="yir-message">
        {pageHeading}
        <Alert variant={status === 'error' ? 'danger' : 'info'}>
          {intl.formatMessage(status === 'error' ? messages.error : messages.unavailable)}
        </Alert>
      </div>
    );
  } else {
    content = <div className="yir-stage"><Review review={review} polling={polling} /></div>;
  }

  return (
    <AnimationSlot level={themeAnimations(theme)}>
      <PageFrame embedded={embedded} style={style}>
        <div className="yir-viewport">
          <HeaderSlot review={review} embedded={embedded} />
          <main id="main" className="yir-main" tabIndex={-1}>{content}</main>
        </div>
        <FooterSlot review={review} embedded={embedded} />
      </PageFrame>
    </AnimationSlot>
  );
};

export default YearInReviewPage;
