import React, { useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { AnimatePresence, m } from 'framer-motion';
import { isRtl, useIntl } from '@edx/frontend-platform/i18n';
import { IconButton } from '@openedx/paragon';
import { ChevronLeft, ChevronRight } from '@openedx/paragon/icons';

import messages from '../messages';
import { useAnimation } from '../animations';

const SWIPE_DISTANCE = 50; // px

const pageIsRtl = (locale) => (typeof document !== 'undefined' && document.documentElement.getAttribute('dir') === 'rtl')
  || isRtl(locale);

/**
 * Story mode: one section per screen, with progress dots, previous/next buttons, arrow keys
 * (Home/End too) and horizontal swipes. Left/right follow the reading direction (flipped in RTL).
 */
const StoryView = ({ sections, renderSection }) => {
  const intl = useIntl();
  const story = useAnimation('story');
  const dot = useAnimation('storyDot');
  const [[index, direction], setPage] = useState([0, 1]);
  const pointer = useRef(null);
  const hintId = useId();
  const rtl = pageIsRtl(intl.locale);
  const total = sections.length;
  const current = Math.min(index, total - 1);

  const go = (target) => {
    const next = Math.max(0, Math.min(total - 1, target));
    if (next !== current) { setPage([next, next > current ? 1 : -1]); }
  };
  // Physical left/right -> previous/next in the reading direction.
  const goLeft = () => go(current + (rtl ? 1 : -1));
  const goRight = () => go(current + (rtl ? -1 : 1));

  const onKeyDown = (event) => {
    const actions = {
      ArrowLeft: goLeft, ArrowRight: goRight, Home: () => go(0), End: () => go(total - 1),
    };
    if (actions[event.key] && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      actions[event.key]();
    }
  };
  const onPointerDown = (event) => { pointer.current = { x: event.clientX, y: event.clientY }; };
  const onPointerUp = (event) => {
    if (!pointer.current) { return; }
    const dx = event.clientX - pointer.current.x;
    const dy = event.clientY - pointer.current.y;
    pointer.current = null;
    if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) { goRight(); } else { goLeft(); }
    }
  };

  const [audience] = sections[current];
  const title = (i) => sections[i][2];
  const position = intl.formatMessage(messages.storyPosition, { title: title(current), index: current + 1, total });
  // Entering content comes from the side we are moving towards.
  const visualDirection = direction * (rtl ? -1 : 1);
  const slideMotion = story.enabled
    ? {
      variants: story.variants, custom: visualDirection, initial: 'enter', animate: 'center', exit: 'exit',
    }
    : {};

  return (
    // Arrow keys work anywhere in the carousel (buttons, dots, the focusable viewport).
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      className="yir-story"
      aria-roledescription="carousel"
      aria-label={intl.formatMessage(messages.storyRegion)}
      onKeyDown={onKeyDown}
    >
      <p id={hintId} className="yir-story__hint">{intl.formatMessage(messages.storyHint)}</p>
      <div className="yir-story__controls">
        <IconButton
          src={ChevronLeft}
          iconClassNames="yir-flip-rtl"
          alt={intl.formatMessage(messages.storyPrevious)}
          onClick={() => go(current - 1)}
          disabled={current === 0}
          variant="primary"
        />
        <ol className="yir-story__dots">
          {sections.map(([key], i) => (
            <li key={key}>
              <button
                type="button"
                className={`yir-story__dot${i === current ? ' yir-story__dot--active' : ''}`}
                aria-label={intl.formatMessage(messages.storyGoTo, { index: i + 1, total, title: title(i) })}
                aria-current={i === current ? 'step' : undefined}
                onClick={() => go(i)}
              >
                <m.span
                  className="yir-story__dot-mark"
                  {...(dot.enabled
                    ? { variants: dot.variants, initial: false, animate: i === current ? 'visible' : 'hidden' }
                    : {})}
                />
              </button>
            </li>
          ))}
        </ol>
        <IconButton
          src={ChevronRight}
          iconClassNames="yir-flip-rtl"
          alt={intl.formatMessage(messages.storyNext)}
          onClick={() => go(current + 1)}
          disabled={current === total - 1}
          variant="primary"
        />
      </div>
      {/* Focusable so the arrow keys work right after clicking in it or tabbing to it. */}
      <div
        className="yir-story__viewport"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        aria-describedby={hintId}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { pointer.current = null; }}
      >
        <AnimatePresence mode="wait" initial={false} custom={visualDirection}>
          <m.div
            key={audience}
            className="yir-story__slide"
            role="group"
            aria-roledescription={intl.formatMessage(messages.storySlide)}
            aria-label={position}
            {...slideMotion}
          >
            {renderSection(sections[current])}
          </m.div>
        </AnimatePresence>
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{position}</p>
    </section>
  );
};

StoryView.propTypes = {
  /** `[audience, stats, title]` per section, in order. */
  sections: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string })),
  ]))).isRequired,
  renderSection: PropTypes.func.isRequired,
};

export default StoryView;
