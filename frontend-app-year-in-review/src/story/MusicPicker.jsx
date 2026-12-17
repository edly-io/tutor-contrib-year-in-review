import React, {
  forwardRef, useEffect, useId, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Icon } from '@openedx/paragon';
import { Close, Equalizer, MusicNote } from '@openedx/paragon/icons';

import messages from '../messages';
import { onMount, useAnimation, useAnimationLevel } from '../animations';
import { trackTitle } from '../music';

const trackShape = PropTypes.shape({ id: PropTypes.string.isRequired, title: PropTypes.string, url: PropTypes.string });

/** The music-note button of the story toolbar that opens the picker. */
export const MusicPickerButton = forwardRef(({ open, controls, onClick }, ref) => {
  const intl = useIntl();
  return (
    <button
      ref={ref}
      type="button"
      className="yir-story__button"
      data-yir-control
      aria-label={intl.formatMessage(messages.musicPickerButton)}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      onClick={onClick}
    >
      <Icon src={MusicNote} />
    </button>
  );
});
MusicPickerButton.displayName = 'MusicPickerButton';
MusicPickerButton.propTypes = {
  open: PropTypes.bool.isRequired,
  controls: PropTypes.string.isRequired,
  onClick: PropTypes.func.isRequired,
};

const KEYS_KEPT_FROM_THE_STORY = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];

/**
 * The music picker: a small non-modal dialog over the story with "Now playing" and a listbox of the
 * tracks (the current one selected). Arrow keys, Home and End move in the list, Enter or Space
 * plays the active track, Escape closes (the focus goes back to the button). Choosing a track keeps
 * the picker open, so the user can listen to a few; it closes with its close button, Escape, a
 * press outside or when the focus leaves it.
 *
 * `onClose(returnFocus)`: `returnFocus` is true when the focus should go back to the button.
 */
const MusicPicker = ({
  id, tracks, current = undefined, onSelect, onClose, toggleRef,
}) => {
  const intl = useIntl();
  const level = useAnimationLevel();
  const panel = useAnimation('musicPicker');
  const option = useAnimation('musicOption');
  const animate = level === 'full';
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const optionId = `${useId()}-track`;
  const [active, setActive] = useState(() => Math.max(0, tracks.findIndex((track) => track.id === current)));
  const currentTrack = tracks.find((track) => track.id === current);

  // Open: the focus goes to the list (on the current track).
  useEffect(() => {
    if (listRef.current) { listRef.current.focus({ preventScroll: true }); }
  }, []);

  // A press outside the picker and its button closes it.
  useEffect(() => {
    const onPointerDown = (event) => {
      const inside = (element) => element && element.contains(event.target);
      if (!inside(rootRef.current) && !inside(toggleRef.current)) { onClose(false); }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [onClose, toggleRef]);

  useEffect(() => {
    const element = document.getElementById(`${optionId}-${active}`);
    if (element && typeof element.scrollIntoView === 'function') { element.scrollIntoView({ block: 'nearest' }); }
  }, [active, optionId]);

  const onKeyDown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) { return; }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
      return;
    }
    if (event.target === listRef.current) {
      const last = tracks.length - 1;
      const moves = {
        ArrowDown: Math.min(last, active + 1),
        ArrowUp: Math.max(0, active - 1),
        Home: 0,
        End: last,
        PageDown: Math.min(last, active + 5),
        PageUp: Math.max(0, active - 5),
      };
      if (event.key in moves) {
        event.preventDefault();
        setActive(moves[event.key]);
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelect(tracks[active].id);
        return;
      }
    }
    // The story's own keys (previous / next slide) do nothing while the picker is open.
    if (KEYS_KEPT_FROM_THE_STORY.includes(event.key)) { event.preventDefault(); }
  };

  const onBlur = (event) => {
    const next = event.relatedTarget;
    const inside = (element) => element && next && element.contains(next);
    if (next && !inside(rootRef.current) && !inside(toggleRef.current)) { onClose(false); }
  };

  const motion = animate && panel.enabled ? { ...onMount(panel), exit: 'exit' } : {};
  const optionMotion = animate && option.enabled ? { variants: option.variants } : {};

  return (
    // The dialog's keys and blur are handled here, for the list and the close button alike.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <m.div
      ref={rootRef}
      id={id}
      className="yir-music"
      role="dialog"
      aria-label={intl.formatMessage(messages.musicPickerTitle)}
      data-yir-control
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      {...motion}
    >
      <div className="yir-music__header">
        <p className="yir-music__title" aria-hidden="true">
          <Icon src={MusicNote} className="yir-music__title-icon" />
          {intl.formatMessage(messages.musicPickerTitle)}
        </p>
        <button
          type="button"
          className="yir-music__close"
          aria-label={intl.formatMessage(messages.musicPickerClose)}
          onClick={() => onClose(true)}
        >
          <Icon src={Close} />
        </button>
      </div>
      <p className="yir-music__now" aria-live="polite" aria-atomic="true">
        {currentTrack ? intl.formatMessage(messages.musicNowPlaying, { title: trackTitle(intl, currentTrack) }) : null}
      </p>
      <m.ul
        ref={listRef}
        className="yir-music__list"
        role="listbox"
        tabIndex={0}
        aria-label={intl.formatMessage(messages.musicPickerList)}
        aria-activedescendant={`${optionId}-${active}`}
        {...(animate && panel.enabled ? { variants: { visible: { transition: { staggerChildren: 0.025 } } } } : {})}
      >
        {tracks.map((track, index) => {
          const selected = track.id === current;
          return (
            // Options of a listbox: the keyboard is handled by the list (aria-activedescendant).
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <m.li
              key={track.id}
              id={`${optionId}-${index}`}
              role="option"
              aria-selected={selected}
              className="yir-music__option"
              data-active={index === active ? 'true' : undefined}
              onClick={() => {
                setActive(index);
                onSelect(track.id);
              }}
              {...optionMotion}
            >
              <span className="yir-music__radio" aria-hidden="true" />
              <span className="yir-music__name">{trackTitle(intl, track)}</span>
              {selected && <Icon src={Equalizer} className="yir-music__playing" />}
            </m.li>
          );
        })}
      </m.ul>
    </m.div>
  );
};

MusicPicker.propTypes = {
  id: PropTypes.string.isRequired,
  tracks: PropTypes.arrayOf(trackShape).isRequired,
  current: PropTypes.string,
  onSelect: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  // eslint-disable-next-line react/forbid-prop-types
  toggleRef: PropTypes.object.isRequired,
};

export default MusicPicker;
