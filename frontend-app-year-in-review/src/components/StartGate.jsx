import React, { useEffect, useId, useRef } from 'react';
import PropTypes from 'prop-types';
import { m, useIsPresent } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Icon } from '@openedx/paragon';
import { PlayArrow } from '@openedx/paragon/icons';

import messages from '../messages';
import {
  onMount, useAnimation, useAnimationOptions, withParent,
} from '../animations';
import { introBackground } from '../illustrations';
import SlideFrame from '../story/SlideFrame';
import Logo from './Logo';
import { useReviewTitles } from './ReviewContext';

const MAX_RINGS = 4;
const MAX_SPARKLES = 8;

const count = (value, fallback, max) => (
  Number.isFinite(value) ? Math.max(0, Math.min(max, Math.round(value))) : fallback
);

/**
 * The play button and its decorations: pulsing rings, a shimmer sweep and orbiting sparkles (the
 * rings and the shimmer only with full motion; the sparkles stay still otherwise).
 */
const StartButton = ({ label, describedBy, onStart }) => {
  const buttonRef = useRef(null);
  const button = useAnimation('startButton');
  const halo = useAnimation('startHalo');
  const shimmer = useAnimation('startShimmer');
  const orbit = useAnimation('startOrbit');
  const sparkle = useAnimation('startSparkle');
  const full = button.level === 'full';
  const rings = full && halo.enabled ? count(halo.options.rings, 3, MAX_RINGS) : 0;
  // Still sparkles too with reduced or no motion; none when the entry is turned off (null).
  const sparkleOptions = useAnimationOptions('startSparkle');
  const sparkles = Object.keys(sparkleOptions).length ? count(sparkleOptions.sparkles, 5, MAX_SPARKLES) : 0;
  const moving = (animation) => full && animation.enabled;

  // The only control on the screen: it takes the focus when it appears.
  useEffect(() => {
    if (buttonRef.current) { buttonRef.current.focus({ preventScroll: true }); }
  }, []);

  const hover = button.enabled && button.variants.hover ? 'hover' : undefined;
  return (
    <div className="yir-start__control">
      <span className="yir-start__halo" aria-hidden="true">
        {Array.from({ length: rings }, (_, ring) => (
          <m.span key={ring} className="yir-start__ring" variants={halo.variants} custom={ring} />
        ))}
      </span>
      {sparkles > 0 && (
        <m.span className="yir-start__orbit" aria-hidden="true" {...(moving(orbit) ? withParent(orbit) : {})}>
          {Array.from({ length: sparkles }, (_, index) => (
            <span
              key={index}
              className="yir-start__sparkle-arm"
              style={{ transform: `rotate(${(360 / sparkles) * index}deg)` }}
            >
              <m.span
                className={`yir-start__sparkle yir-start__sparkle--${index % 3}`}
                {...(moving(sparkle) ? { variants: sparkle.variants, custom: index } : {})}
              />
            </span>
          ))}
        </m.span>
      )}
      <m.button
        ref={buttonRef}
        type="button"
        className="yir-start__button"
        aria-label={label}
        aria-describedby={describedBy}
        onClick={onStart}
        // Its own states: with gestures (hover, tap) it does not follow the screen's labels.
        {...onMount(button)}
        {...(button.enabled && button.variants.exit ? { exit: 'exit' } : {})}
        whileHover={hover}
        whileFocus={hover}
        whileTap={button.enabled && button.variants.tap ? 'tap' : undefined}
      >
        <span className="yir-start__shine" aria-hidden="true">
          {moving(shimmer) && <m.span className="yir-start__shimmer" variants={shimmer.variants} />}
        </span>
        <Icon src={PlayArrow} className="yir-start__icon" />
      </m.button>
    </div>
  );
};

StartButton.propTypes = {
  label: PropTypes.string.isRequired,
  describedBy: PropTypes.string.isRequired,
  onStart: PropTypes.func.isRequired,
};

/**
 * The start screen, shown when the browser does not let the page play the music by itself: the
 * intro's background and logo, the title and a big play button. Pressing it (a user gesture)
 * starts the music and the story from its first slide (`start`); the screen then zooms away.
 */
const StartGate = ({ review, start }) => {
  const intl = useIntl();
  const hintId = useId();
  const present = useIsPresent();
  const gate = useAnimation('startGate');
  const item = useAnimation('slideItem');
  const titles = useReviewTitles();
  const title = titles.page(review.year);
  // An empty message (e.g. a translation or override left blank) shows no line at all.
  const hint = intl.formatMessage(messages.startHint).trim();

  return (
    <m.section
      className="yir-start"
      aria-label={title}
      aria-hidden={present ? undefined : true}
      {...(present ? {} : { inert: '' })}
      {...onMount(gate)}
      {...(gate.enabled && gate.variants.exit ? { exit: 'exit' } : {})}
    >
      <SlideFrame kind="intro" tone="dark" background={introBackground(review.theme)}>
        <div className="yir-slide__body yir-start__body">
          <m.div className="yir-slide__top" {...withParent(item)}>
            <Logo theme={review.theme} branding={review.branding} plate className="yir-logo--hero" />
          </m.div>
          <StartButton
            label={titles.start(review.year)}
            describedBy={hint ? hintId : undefined}
            onStart={start}
          />
          <div className="yir-start__text">
            <m.h1 className="yir-start__title" {...withParent(item)}>{title}</m.h1>
            {hint && (
              <m.p id={hintId} className="yir-start__hint" role="status" {...withParent(item)}>
                {hint}
              </m.p>
            )}
          </div>
        </div>
      </SlideFrame>
    </m.section>
  );
};

StartGate.propTypes = {
  review: PropTypes.shape({
    year: PropTypes.number.isRequired,
    theme: PropTypes.shape({ logo_url: PropTypes.string, hero_image_url: PropTypes.string }),
    branding: PropTypes.shape({ platform_name: PropTypes.string, logo_url: PropTypes.string }),
  }).isRequired,
  /** Starts the music and the story; call it from the click (or key) handler. */
  start: PropTypes.func.isRequired,
};

export default StartGate;
