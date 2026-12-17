import React, {
  forwardRef, useEffect, useId, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Icon } from '@openedx/paragon';
import {
  Close, ContentCopy, Facebook, Share,
} from '@openedx/paragon/icons';

import messages from '../messages';
import {
  onMount, useAnimation, useAnimationLevel, withParent,
} from '../animations';
import {
  buildPostText, canShareNatively, copyText, facebookShareUrl, xShareUrl,
} from '../data/share';
import ShareSlot from '../plugin-slots/ShareSlot';
import formatUnit from './cards/units';

/** The share state of `useShare`: `{ available, enabled, shareUrl, status, enable() }`. */
export const shareShape = PropTypes.shape({
  available: PropTypes.bool,
  enabled: PropTypes.bool,
  shareUrl: PropTypes.string,
  status: PropTypes.oneOf(['idle', 'loading', 'error']),
  enable: PropTypes.func,
});

const summaryShape = PropTypes.shape({
  id: PropTypes.string,
  label: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  unit: PropTypes.string,
});

/** Whether the share link is there (the dialog shows the share buttons). */
export const shareReady = (share) => Boolean(share?.enabled && share?.shareUrl);

/** The X mark, drawn inline (Paragon has no icon for it). */
const XMark = (props) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" {...props}>
    <path
      fill="currentColor"
      d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z"
    />
  </svg>
);

/** "Courses passed: 4" for each summary line, for the post text. */
export function totalsText(intl, summaries = []) {
  return summaries.map((summary) => {
    const value = typeof summary.value === 'number' ? intl.formatNumber(summary.value) : String(summary.value);
    const unit = formatUnit(intl, summary.unit, summary.value);
    return `${summary.label}: ${value}${unit ? ` ${unit}` : ''}`;
  });
}

/** The share button of the story toolbar (next to the sound button): opens the share dialog. */
export const ShareButton = forwardRef(({ open, controls, onClick }, ref) => {
  const intl = useIntl();
  return (
    <button
      ref={ref}
      type="button"
      className="yir-story__button"
      data-yir-control
      aria-label={intl.formatMessage(messages.shareButton)}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      onClick={onClick}
    >
      <Icon src={Share} />
    </button>
  );
});
ShareButton.displayName = 'ShareButton';
ShareButton.propTypes = {
  open: PropTypes.bool.isRequired,
  controls: PropTypes.string.isRequired,
  onClick: PropTypes.func.isRequired,
};

/**
 * The content of the share dialog (default content of the share slot), by state:
 * - loading (the link is being made): a spinner and "Generating share link";
 * - error: what went wrong and a Retry button (`share.enable()` again);
 * - ready: what the link makes public, then Facebook, X, Copy link and, where the Web Share API
 *   exists, the device's share sheet. The links open in a new tab. The link shared is the LMS page
 *   of the review (`shareUrl`), which gives the networks their preview and sends people on to the story.
 *
 * One live region (`role="status"`) says each change: the loading text, the error, "Link copied".
 */
export const ShareContent = ({ review, summaries = [], share }) => {
  const intl = useIntl();
  const level = useAnimationLevel();
  const link = useAnimation('shareLink');
  const animate = level === 'full' && link.enabled;
  const retryRef = useRef(null);
  const [copyStatus, setCopyStatus] = useState(null);
  const [nativeShare] = useState(canShareNatively);
  const ready = shareReady(share);
  const failed = !ready && share.status === 'error';
  const { shareUrl } = share;

  useEffect(() => { setCopyStatus(null); }, [shareUrl]);
  // After an error, the focus goes to Retry (the dialog stays where it was otherwise).
  useEffect(() => {
    if (failed && retryRef.current) { retryRef.current.focus({ preventScroll: true }); }
  }, [failed]);

  const postText = buildPostText({
    prefix: intl.formatMessage(messages.sharePostPrefix, { year: review.year }),
    totals: totalsText(intl, summaries),
    suffix: intl.formatMessage(messages.shareHashtag).trim(),
  });

  const onCopy = async () => {
    const copied = await copyText(shareUrl);
    setCopyStatus(copied
      ? intl.formatMessage(messages.shareCopied)
      : intl.formatMessage(messages.shareCopyFailed, { url: shareUrl }));
  };
  const onNativeShare = async () => {
    try {
      await navigator.share({
        title: intl.formatMessage(messages.shareTitle, { year: review.year }), text: postText, url: shareUrl,
      });
    } catch (error) {
      // Dismissed (AbortError) or refused: nothing to do; the other buttons stay.
    }
  };

  let statusText = '';
  if (ready) {
    statusText = copyStatus || '';
  } else {
    statusText = intl.formatMessage(failed ? messages.shareError : messages.shareGenerating);
  }

  const itemProps = { className: 'yir-share__item', ...(animate ? withParent(link) : {}) };
  const listMotion = animate
    ? { variants: { hidden: {}, visible: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } } }, initial: 'hidden', animate: 'visible' }
    : {};

  return (
    <div className="yir-share" data-state={(ready && 'ready') || (failed && 'error') || 'loading'}>
      {ready && (
        <>
          <p className="yir-share__help">{intl.formatMessage(messages.shareHelp)}</p>
          <m.ul className="yir-share__links" aria-label={intl.formatMessage(messages.shareLinks)} {...listMotion}>
            <m.li {...itemProps}>
              <a
                className="yir-share__button yir-share__button--facebook"
                href={facebookShareUrl(shareUrl)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={intl.formatMessage(messages.shareFacebookLabel)}
              >
                <span className="yir-share__badge" aria-hidden="true"><Icon src={Facebook} className="yir-share__icon" /></span>
                <span className="yir-share__name" aria-hidden="true">{intl.formatMessage(messages.shareFacebook)}</span>
              </a>
            </m.li>
            <m.li {...itemProps}>
              <a
                className="yir-share__button yir-share__button--x"
                href={xShareUrl({ text: postText, url: shareUrl })}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={intl.formatMessage(messages.shareXLabel)}
              >
                <span className="yir-share__badge" aria-hidden="true"><XMark className="yir-share__icon" /></span>
                <span className="yir-share__name" aria-hidden="true">{intl.formatMessage(messages.shareX)}</span>
              </a>
            </m.li>
            <m.li {...itemProps}>
              <button type="button" className="yir-share__button yir-share__button--copy" onClick={onCopy}>
                <span className="yir-share__badge" aria-hidden="true"><Icon src={ContentCopy} className="yir-share__icon" /></span>
                <span className="yir-share__name">{intl.formatMessage(messages.shareCopy)}</span>
              </button>
            </m.li>
            {nativeShare && (
              <m.li {...itemProps}>
                <button
                  type="button"
                  className="yir-share__button yir-share__button--more"
                  aria-label={intl.formatMessage(messages.shareMoreLabel)}
                  onClick={onNativeShare}
                >
                  <span className="yir-share__badge" aria-hidden="true"><Icon src={Share} className="yir-share__icon" /></span>
                  <span className="yir-share__name" aria-hidden="true">{intl.formatMessage(messages.shareMore)}</span>
                </button>
              </m.li>
            )}
          </m.ul>
        </>
      )}
      {!ready && !failed && <span className="yir-share__spinner" aria-hidden="true" />}
      <p className={`yir-share__status${failed ? ' yir-share__status--error' : ''}`} role="status" aria-live="polite">
        {statusText}
      </p>
      {failed && (
        <button ref={retryRef} type="button" className="yir-share__retry" onClick={() => share.enable()}>
          {intl.formatMessage(messages.shareRetry)}
        </button>
      )}
    </div>
  );
};

ShareContent.propTypes = {
  review: PropTypes.shape({ year: PropTypes.number.isRequired }).isRequired,
  summaries: PropTypes.arrayOf(summaryShape),
  share: shareShape.isRequired,
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), '
  + 'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const KEYS_KEPT_FROM_THE_STORY = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];

/**
 * The share dialog, over the story (a centered card; a bottom sheet on narrow stages). Modal: the
 * focus stays in it (Tab and Shift+Tab cycle), Escape, its close button or a press on the backdrop
 * close it, and the focus then goes back to the share button. Its content is the share slot.
 *
 * `onClose(returnFocus)`: `returnFocus` is true when the focus should go back to the button.
 */
const ShareModal = ({
  id, review, summaries = [], share, onClose,
}) => {
  const intl = useIntl();
  const level = useAnimationLevel();
  const panel = useAnimation('shareModal');
  const animate = level === 'full' && panel.enabled;
  const dialogRef = useRef(null);
  const titleId = `${useId()}-share-title`;
  const close = () => onClose(true);

  // Open: the focus goes into the dialog (its title is read first).
  useEffect(() => {
    if (dialogRef.current) { dialogRef.current.focus({ preventScroll: true }); }
  }, []);
  // When the element with the focus goes away (e.g. Retry while the link is made), keep it inside.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) { dialog.focus({ preventScroll: true }); }
  }, [share.status, share.enabled, share.shareUrl]);

  const onKeyDown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) { return; }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
      return;
    }
    if (event.key === 'Tab') {
      const focusable = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE))
        .filter((element) => !element.closest('[aria-hidden="true"]'));
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    // The story's own keys (previous / next slide) do nothing while the dialog is open.
    if (KEYS_KEPT_FROM_THE_STORY.includes(event.key)) { event.preventDefault(); }
  };

  const motion = animate ? { ...onMount(panel), exit: 'exit' } : {};

  return (
    <div className="yir-share-modal" data-yir-control>
      {/* A press on the backdrop closes the dialog (Escape and the close button do too). */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div className="yir-share-modal__backdrop" data-testid="share-backdrop" onClick={close} />
      {/* The dialog's keys (Escape, focus trap) are handled here, for all its content. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <m.div
        ref={dialogRef}
        id={id}
        className="yir-share-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        {...motion}
      >
        <div className="yir-share-modal__header">
          <h2 id={titleId} className="yir-share-modal__title">
            <Icon src={Share} className="yir-share-modal__title-icon" />
            {intl.formatMessage(messages.shareDialogTitle, { year: review.year })}
          </h2>
          <button
            type="button"
            className="yir-share-modal__close"
            aria-label={intl.formatMessage(messages.shareDialogClose)}
            onClick={close}
          >
            <Icon src={Close} />
          </button>
        </div>
        <ShareSlot review={review} summaries={summaries} share={share} close={close}>
          <ShareContent review={review} summaries={summaries} share={share} />
        </ShareSlot>
      </m.div>
    </div>
  );
};

ShareModal.propTypes = {
  id: PropTypes.string.isRequired,
  review: PropTypes.shape({ year: PropTypes.number.isRequired }).isRequired,
  summaries: PropTypes.arrayOf(summaryShape),
  share: shareShape.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default ShareModal;
