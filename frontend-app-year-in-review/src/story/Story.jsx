import React, {
  useCallback, useEffect, useId, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import { isRtl, useIntl } from '@edx/frontend-platform/i18n';
import { Icon } from '@openedx/paragon';
import {
  ChevronLeft, ChevronRight, Pause, PlayArrow, VolumeOff, VolumeUp,
} from '@openedx/paragon/icons';

import messages from '../messages';
import {
  useAnimation, useAnimationLevel, useAnimationOptions,
} from '../animations';
import { autoplayDefault, slideDuration } from '../data/slides';
import useStoryTimer from './useStoryTimer';
import { useBackgroundMusic, useSoundPreference } from '../music';
import MusicPickerSlot from '../plugin-slots/MusicPickerSlot';
import MusicPicker, { MusicPickerButton } from './MusicPicker';
import ShareModal, { ShareButton, shareReady, shareShape } from '../components/ShareModal';

export const SWIPE_DISTANCE = 50; // px
export const HOLD_MS = 250; // a press at least this long is a hold (pause), not a tap

const pageIsRtl = (locale) => (typeof document !== 'undefined' && document.documentElement.getAttribute('dir') === 'rtl')
  || isRtl(locale);

// Elements of the story's own UI (pause, replay...): pressing them is not a tap on the slide.
const CONTROL = '[data-yir-control]';
const isControl = (element) => Boolean(element && element.closest && element.closest(CONTROL));

function usePageHidden() {
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return hidden;
}

/** One slide. While it leaves (exit animation) it is hidden from assistive tech and inert. */
const SlideShell = ({ label, motionProps, children }) => {
  const intl = useIntl();
  const present = useIsPresent();
  return (
    <m.div
      className="yir-story__slide"
      role="group"
      aria-roledescription={intl.formatMessage(messages.storySlide)}
      aria-label={label}
      aria-hidden={present ? undefined : true}
      {...(present ? {} : { inert: '' })}
      {...motionProps}
    >
      {children}
    </m.div>
  );
};
SlideShell.propTypes = {
  label: PropTypes.string.isRequired,
  // eslint-disable-next-line react/forbid-prop-types
  motionProps: PropTypes.object.isRequired,
  children: PropTypes.node.isRequired,
};

/**
 * The story player: full slides shown one at a time, like a "wrapped" story.
 *
 * - Segmented progress bars; each slide stays for its duration (`storyTimer`), then the next one
 *   comes. The last slide (summary) stays.
 * - Pauses while pressed and held, while the mouse is over it, while it has keyboard focus, while
 *   the page is hidden, and with the pause button (which also starts the story when it does not
 *   play by itself, e.g. with reduced motion).
 * - Tap (or click) the left or right half, swipe, or use the arrow keys (Home/End too) to move.
 *   Left/right follow the reading direction (flipped in right-to-left pages).
 * - With a `music` track: soft music in a loop and a sound on/off button next to the pause button.
 *   It fades out while the story is paused (pause button or hold) or the page is hidden. It does
 *   not start by itself with reduced motion (unless the user turned the sound on before), nor after
 *   the user turned it off.
 * - With `tracks` (more than one) and `onSelectTrack`: a music-note button next to the sound button
 *   opens the music picker (`MusicPicker`). The story pauses while it is open, and the music plays
 *   even when the story was paused, so the user hears the tracks; choosing one turns the sound on.
 * - With `share` (the user's own review, when they may share it, see `useShare`): a share button
 *   next to the sound button opens the share dialog (`ShareModal`), and asks the LMS for the link
 *   first when there is none yet. The story pauses while the dialog is open.
 */
const Story = ({
  slides, renderSlide, slideTitle, onShow = undefined, notice = null, music = null, audio = undefined,
  startedByPress = false, label = undefined, tracks = null, trackId = undefined, onSelectTrack = undefined,
  share = null, review = null, summaries = undefined,
}) => {
  const intl = useIntl();
  const level = useAnimationLevel();
  const timer = useAnimationOptions('storyTimer');
  const transition = useAnimation(level === 'full' ? 'slide' : 'slideFade');
  const rtl = pageIsRtl(intl.locale);
  const stageRef = useRef(null);
  const gesture = useRef(null);
  const suppressClick = useRef(false);
  const keyboardMode = useRef(false);
  // Started by a press over the stage (start screen): the pointer already there does not pause the
  // story (like after the play button) until it leaves the story once.
  const hoverArmed = useRef(!startedByPress);

  const [position, setPosition] = useState({
    key: slides[0]?.key, index: 0, direction: 1, visit: 0,
  });
  const total = slides.length;
  const found = slides.findIndex((item) => item.key === position.key);
  // When the slides change (pending stats arrived), stay on the same slide, or near it.
  const index = found >= 0 ? found : Math.min(position.index, total - 1);
  const slide = slides[index];

  const defaultPlaying = autoplayDefault(timer, level);
  const [playing, setPlaying] = useState(defaultPlaying);
  useEffect(() => { setPlaying(defaultPlaying); }, [defaultPlaying]);
  const [holding, setHolding] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const hidden = usePageHidden();
  const [userPaused, setUserPaused] = useState(false);
  // A press is a hold (which fades the music) once it lasts HOLD_MS; a tap does not dip it.
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!holding) {
      setHeld(false);
      return undefined;
    }
    const holdTimer = setTimeout(() => setHeld(true), HOLD_MS);
    return () => clearTimeout(holdTimer);
  }, [holding]);
  const [soundOn, toggleSound, setSound] = useSoundPreference(level === 'full');
  const canPick = Boolean(music) && Array.isArray(tracks) && tracks.length > 1 && typeof onSelectTrack === 'function';
  const [pickerOpen, setPickerOpen] = useState(false);
  const picking = canPick && pickerOpen;
  const pickerId = `${useId()}-music`;
  const pickerButton = useRef(null);
  const canShare = Boolean(share?.available) && Boolean(review);
  const [shareOpen, setShareOpen] = useState(false);
  const sharing = canShare && shareOpen;
  const shareId = `${useId()}-share`;
  const shareButton = useRef(null);
  useBackgroundMusic({
    src: music,
    audio: music ? audio : null,
    audible: Boolean(music) && soundOn && !hidden && (picking || !(userPaused || held)),
  });
  const running = playing && total > 1 && !(holding || hovering || focused || hidden || picking || sharing);
  const closePicker = useCallback((returnFocus) => {
    setPickerOpen(false);
    if (returnFocus && pickerButton.current) { pickerButton.current.focus({ preventScroll: true }); }
  }, []);
  const openShare = () => {
    setPickerOpen(false);
    setShareOpen(true);
    // No link yet (or the last try failed): make it now; the dialog shows the loader meanwhile.
    if (!shareReady(share) && share.status !== 'loading') { share.enable(); }
  };
  const closeShare = useCallback((returnFocus) => {
    setShareOpen(false);
    if (returnFocus && shareButton.current) { shareButton.current.focus({ preventScroll: true }); }
  }, []);
  const selectTrack = useCallback((id) => {
    if (id !== trackId) { onSelectTrack(id); }
    if (!soundOn) { setSound(true); }
  }, [trackId, onSelectTrack, soundOn, setSound]);
  const duration = slideDuration(slide, timer);
  // How many buttons the toolbar has (the slides' logos stay clear of it, see index.scss).
  const toolbarButtons = [canPick, Boolean(music), canShare, total > 1].filter(Boolean).length;

  const go = (target) => {
    const next = Math.max(0, Math.min(total - 1, target));
    if (next === index) { return; }
    setPosition((previous) => ({
      key: slides[next].key, index: next, direction: next > index ? 1 : -1, visit: previous.visit + 1,
    }));
  };
  const back = () => go(index - 1);
  const forward = () => go(index + 1);
  // Physical left/right -> previous/next in the reading direction.
  const goLeft = rtl ? forward : back;
  const goRight = rtl ? back : forward;

  const replay = () => {
    setPosition((previous) => ({
      key: slides[0].key, index: 0, direction: 1, visit: previous.visit + 1,
    }));
    setPlaying(true);
    setUserPaused(false);
    if (stageRef.current) { stageRef.current.focus({ preventScroll: true }); }
  };

  const timed = useStoryTimer({
    duration: duration * 1000,
    running,
    resetKey: `${slide.key}:${position.visit}`,
    onEnd: forward,
  });

  useEffect(() => {
    if (onShow) { onShow(slides[index + 1]); }
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) { return; }
    const actions = {
      ArrowLeft: goLeft, ArrowRight: goRight, Home: () => go(0), End: () => go(total - 1),
    };
    if (actions[event.key]) {
      event.preventDefault();
      actions[event.key]();
    }
  };
  // The arrow keys also work when nothing has the focus (e.g. right after the page loads).
  const onKeyDownRef = useRef(onKeyDown);
  onKeyDownRef.current = onKeyDown;
  useEffect(() => {
    const onWindowKeyDown = (event) => {
      keyboardMode.current = true;
      const active = document.activeElement;
      if (!active || active === document.body) { onKeyDownRef.current(event); }
    };
    const onWindowPointerDown = () => { keyboardMode.current = false; };
    window.addEventListener('keydown', onWindowKeyDown);
    window.addEventListener('pointerdown', onWindowPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onWindowKeyDown);
      window.removeEventListener('pointerdown', onWindowPointerDown, true);
    };
  }, []);

  const endGesture = useCallback(() => {
    gesture.current = null;
    setHolding(false);
  }, []);
  const onPointerDown = (event) => {
    suppressClick.current = false;
    if (isControl(event.target) || (event.pointerType === 'mouse' && event.button !== 0)) { return; }
    if (picking) {
      // This press closes the picker (see `MusicPicker`): it is not a tap on the slide.
      suppressClick.current = true;
      return;
    }
    gesture.current = { x: event.clientX, y: event.clientY, time: Date.now() };
    setHolding(true);
  };
  const onPointerUp = (event) => {
    const start = gesture.current;
    endGesture();
    if (!start) { return; }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
      suppressClick.current = true;
      if (dx < 0) { goRight(); } else { goLeft(); }
    } else if (Date.now() - start.time >= HOLD_MS) {
      suppressClick.current = true; // a hold only paused
    }
  };
  const onPointerEnter = (event) => {
    if (hoverArmed.current && event.pointerType !== 'touch' && event.pointerType !== 'pen') { setHovering(true); }
  };
  const onPointerLeave = () => {
    hoverArmed.current = true;
    setHovering(false);
    if (gesture.current) { endGesture(); }
  };
  const onFocus = (event) => {
    if (keyboardMode.current && !isControl(event.target)) { setFocused(true); }
  };
  const onBlur = (event) => {
    const next = event.relatedTarget;
    if (!next || !stageRef.current || !stageRef.current.contains(next) || isControl(next)) { setFocused(false); }
  };
  const tap = (action) => () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    action();
  };
  const togglePlaying = () => {
    setHovering(false); // the click itself should not leave the story paused by the hover
    setUserPaused(playing);
    setPlaying((value) => !value);
  };

  const title = (i) => slideTitle(slides[i]);
  const positionText = intl.formatMessage(messages.storyPosition, { title: title(index), index: index + 1, total });
  const visualDirection = position.direction * (rtl ? -1 : 1);
  const motionProps = transition.enabled
    ? {
      variants: transition.variants, custom: visualDirection, initial: 'enter', animate: 'center', exit: 'exit',
    }
    : {};

  return (
    // Keys, swipes and taps work anywhere in the story: it is the carousel itself.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      ref={stageRef}
      className="yir-story"
      aria-roledescription={intl.formatMessage(messages.storyRegion)}
      aria-label={label || intl.formatMessage(messages.storyLabel)}
      tabIndex={-1}
      data-kind={slide.kind}
      data-tone={slide.tone || 'dark'}
      data-playing={running ? 'true' : 'false'}
      style={{ '--yir-toolbar-buttons': toolbarButtons }}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={endGesture}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {/* The back and forward halves (taps, clicks, keyboard). Under the slides, which let pointer
          events through to them; their chevrons are drawn above the slides (`__hints`). */}
      <button
        type="button"
        className="yir-story__nav yir-story__nav--back"
        aria-label={intl.formatMessage(messages.storyPrevious)}
        aria-disabled={index === 0}
        onClick={tap(back)}
      />
      <button
        type="button"
        className="yir-story__nav yir-story__nav--forward"
        aria-label={intl.formatMessage(messages.storyNext)}
        aria-disabled={index === total - 1}
        onClick={tap(forward)}
      />

      <div className="yir-story__slides">
        <AnimatePresence initial={false} custom={visualDirection}>
          <SlideShell key={`${slide.key}`} label={positionText} motionProps={motionProps}>
            {renderSlide(slide, {
              index, total, replay, active: true, visit: position.visit,
            })}
          </SlideShell>
        </AnimatePresence>
      </div>

      <div className="yir-story__hints" aria-hidden="true">
        <span className="yir-story__hint yir-story__hint--back"><Icon src={ChevronLeft} className="yir-flip-rtl" /></span>
        <span className="yir-story__hint yir-story__hint--forward"><Icon src={ChevronRight} className="yir-flip-rtl" /></span>
      </div>

      <div className="yir-story__chrome">
        <ol className="yir-progress" aria-hidden="true">
          {slides.map((item, i) => {
            let state = i < index ? 'done' : 'todo';
            if (i === index) { state = timed ? 'timed' : 'done'; }
            return (
              <li key={item.key} className="yir-progress__segment">
                <span
                  key={i === index ? `${item.key}:${position.visit}` : item.key}
                  className={`yir-progress__fill yir-progress__fill--${state}`}
                  style={state === 'timed'
                    ? { animationDuration: `${duration}s`, animationPlayState: running ? 'running' : 'paused' }
                    : undefined}
                />
              </li>
            );
          })}
        </ol>
        {(total > 1 || music || canShare) && (
          <div className="yir-story__toolbar">
            {canPick && (
              <MusicPickerButton
                ref={pickerButton}
                open={picking}
                controls={pickerId}
                onClick={() => setPickerOpen((value) => !value)}
              />
            )}
            {music && (
              <button
                type="button"
                className="yir-story__button"
                data-yir-control
                aria-label={intl.formatMessage(soundOn ? messages.soundOff : messages.soundOn)}
                onClick={toggleSound}
              >
                <Icon src={soundOn ? VolumeUp : VolumeOff} />
              </button>
            )}
            {canShare && (
              <ShareButton ref={shareButton} open={sharing} controls={shareId} onClick={openShare} />
            )}
            {total > 1 && (
              <button
                type="button"
                className="yir-story__button"
                data-yir-control
                aria-label={intl.formatMessage(playing ? messages.storyPause : messages.storyPlay)}
                onClick={togglePlaying}
              >
                <Icon src={playing ? Pause : PlayArrow} />
              </button>
            )}
          </div>
        )}
        {notice}
      </div>

      <AnimatePresence>
        {picking && (
          <MusicPickerSlot key="music" tracks={tracks} current={trackId} select={selectTrack} close={closePicker}>
            <MusicPicker
              id={pickerId}
              tracks={tracks}
              current={trackId}
              onSelect={selectTrack}
              onClose={closePicker}
              toggleRef={pickerButton}
            />
          </MusicPickerSlot>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sharing && (
          <ShareModal
            key="share"
            id={shareId}
            review={review}
            summaries={summaries}
            share={share}
            onClose={closeShare}
          />
        )}
      </AnimatePresence>

      <p className="sr-only" aria-live={running ? 'off' : 'polite'} aria-atomic="true">{positionText}</p>
    </section>
  );
};

Story.propTypes = {
  /** `{ key, kind, tone, ... }` per slide, in order (see `data/slides.js`). */
  slides: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string.isRequired, kind: PropTypes.string, tone: PropTypes.oneOf(['dark', 'light']),
  })).isRequired,
  /**
   * `(slide, { index, total, replay, active, visit }) => node`: the slide's content. `visit` changes
   * each time the story moves, e.g. to restart a slide's one-off effects when it is shown again.
   */
  renderSlide: PropTypes.func.isRequired,
  /** `(slide) => string`: the slide's name for assistive technology. */
  slideTitle: PropTypes.func.isRequired,
  /** Called with the slide after the one shown (or undefined), e.g. to preload its background. */
  onShow: PropTypes.func,
  /** Shown over the slides, under the progress bars (e.g. the "still being prepared" notice). */
  notice: PropTypes.node,
  /** URL of the background music (see `music/index.js`, `resolveTrack`); none when null. */
  music: PropTypes.string,
  /**
   * The `<audio>` element of `music`, when the page made it (`useMusicElement`, e.g. for the
   * autoplay check); the story makes its own when undefined.
   */
  // eslint-disable-next-line react/forbid-prop-types
  audio: PropTypes.object,
  /**
   * Whether a press over the stage started the story (the start screen's play button): the pointer
   * resting there then does not pause it until it leaves the story once.
   */
  startedByPress: PropTypes.bool,
  /** Accessible name of the story (default "Your year in review"). */
  label: PropTypes.string,
  /** The tracks of the music picker (`{ id, title, url }`, see `music/index.js`, `trackList`). */
  tracks: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired, title: PropTypes.string, url: PropTypes.string,
  })),
  /** Id of the track playing (`music`). */
  trackId: PropTypes.string,
  /** `(id) => void`: plays another track (the page switches `music` and `audio`). */
  onSelectTrack: PropTypes.func,
  /**
   * Share state of the user's own review (`useShare`): the share button and dialog, when
   * `share.available`. None on a shared review.
   */
  share: shareShape,
  /** The review (its year), for the share dialog. */
  review: PropTypes.shape({ year: PropTypes.number.isRequired }),
  /** The summary lines (`collectSummaries`), for the post text of the share dialog. */
  summaries: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, label: PropTypes.string })),
};

export default Story;
