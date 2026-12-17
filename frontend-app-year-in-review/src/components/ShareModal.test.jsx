import React from 'react';
import PropTypes from 'prop-types';
import {
  act, fireEvent, render, screen, within,
} from '@testing-library/react';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { LazyMotion, domAnimation } from 'framer-motion';

import { AnimationProvider } from '../animations';
import { buildSlides } from '../data/slides';
import { enableSharing } from '../data/api';
import useShare from '../data/useShare';
import Story from '../story/Story';

jest.mock('../data/api', () => ({ enableSharing: jest.fn() }));
jest.mock('@edx/frontend-platform/logging', () => ({ logError: jest.fn() }));
jest.mock('@openedx/frontend-plugin-framework', () => ({
  // Render the slot's default content, as when no plugin is configured.
  PluginSlot: ({ children }) => children || null,
}));

const SHARE_URL = 'https://lms.example.com/year-in-review/shared/5f0c1c9e-8d1e-4c1b-9a43-6e2f4b7d9a10/';
const review = { year: 2026 };
const stats = [{ id: 'a', type: 'number', title: 'A' }, { id: 'b', type: 'number', title: 'B' }];
const slides = buildSlides(stats);
const summaries = [
  { id: 'badges', label: 'Badges earned', value: 14 },
  { id: 'speeches', label: 'Speeches given', value: 9 },
  {
    id: 'days', label: 'Days you learned', value: 104, unit: 'days',
  },
  { id: 'feedback', label: 'Feedback', value: '24 given · 31 received' },
];
const NOT_SHARED = { available: true, enabled: false, share_url: null };
const SHARED = { available: true, enabled: true, share_url: SHARE_URL };

// Like the page: the share state comes from `useShare`, the story shows the button and dialog.
const Harness = ({ initial }) => {
  const share = useShare(initial);
  return (
    <Story
      slides={slides}
      slideTitle={(slide) => slide.stat?.title || slide.kind}
      renderSlide={(slide) => <p>{slide.stat?.title || slide.kind}</p>}
      share={share.available ? share : null}
      review={review}
      summaries={summaries}
    />
  );
};
Harness.propTypes = { initial: PropTypes.object }; // eslint-disable-line react/forbid-prop-types
Harness.defaultProps = { initial: undefined };

const renderStory = (initial = NOT_SHARED, level = 'off') => render(
  <IntlProvider locale="en">
    <LazyMotion features={domAnimation}>
      <AnimationProvider level={level}><Harness initial={initial} /></AnimationProvider>
    </LazyMotion>
  </IntlProvider>,
);

const flush = () => act(async () => { await Promise.resolve(); });
const shareButton = () => screen.queryByRole('button', { name: 'Share your year in review' });
const dialog = () => screen.queryByRole('dialog', { name: 'Share your 2026 in review' });
const story = () => screen.getByRole('region', { name: 'Your year in review' });
const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
};

describe('the share button and dialog', () => {
  beforeEach(() => {
    enableSharing.mockReset();
    delete navigator.share;
  });

  it('shows the share button only when sharing is available', () => {
    const { unmount } = renderStory(NOT_SHARED);
    const button = shareButton();
    expect(button).toHaveAttribute('data-yir-control');
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    unmount();
    renderStory({ available: false, enabled: false, share_url: null });
    expect(shareButton()).toBeNull();
  });

  it('has no share button without share state (e.g. a shared review)', () => {
    renderStory(null);
    expect(shareButton()).toBeNull();
  });

  it('shows the share links at once when the review is already shared (no request)', () => {
    renderStory(SHARED);
    fireEvent.click(shareButton());
    const modal = dialog();
    expect(modal).toHaveAttribute('aria-modal', 'true');
    expect(shareButton()).toHaveAttribute('aria-expanded', 'true');
    expect(shareButton()).toHaveAttribute('aria-controls', modal.id);
    expect(enableSharing).not.toHaveBeenCalled();
    expect(within(modal).queryByText('Generating share link')).toBeNull();

    const facebook = within(modal).getByRole('link', { name: 'Share on Facebook (opens in a new tab)' });
    expect(facebook).toHaveAttribute('href', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}`);
    expect(facebook).toHaveAttribute('target', '_blank');
    expect(facebook).toHaveAttribute('rel', 'noopener noreferrer');

    const xLink = within(modal).getByRole('link', { name: 'Share on X (opens in a new tab)' });
    expect(xLink).toHaveAttribute('rel', 'noopener noreferrer');
    const href = xLink.getAttribute('href');
    expect(href).toContain(`&url=${encodeURIComponent(SHARE_URL)}`);
    expect(href).not.toMatch(/ /);
    const x = new URL(href);
    expect(x.origin + x.pathname).toBe('https://x.com/intent/post');
    expect(x.searchParams.get('url')).toBe(SHARE_URL);
    expect(x.searchParams.get('text')).toBe(
      'My 2026 in review: Badges earned: 14, Speeches given: 9, Days you learned: 104 days, '
      + 'Feedback: 24 given · 31 received #YearInReview',
    );
    expect(within(modal).getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    // No Web Share API here: no "More" button.
    expect(within(modal).queryByRole('button', { name: 'Share with another app' })).toBeNull();
  });

  it('makes the link first when the review is not shared: loader, POST, then the links', async () => {
    const request = deferred();
    enableSharing.mockReturnValue(request.promise);
    renderStory(NOT_SHARED);
    fireEvent.click(shareButton());

    const modal = dialog();
    expect(enableSharing).toHaveBeenCalledTimes(1);
    expect(within(modal).getByRole('status')).toHaveTextContent('Generating share link');
    expect(within(modal).getByRole('status')).toHaveAttribute('aria-live', 'polite');
    expect(within(modal).queryByRole('link')).toBeNull();

    await act(async () => { request.resolve({ enabled: true, share_url: SHARE_URL }); });
    expect(within(modal).queryByText('Generating share link')).toBeNull();
    expect(within(modal).getByRole('link', { name: /Facebook/ })).toHaveAttribute(
      'href',
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}`,
    );
    expect(within(modal).getByRole('link', { name: /on X/ })).toBeInTheDocument();
    expect(modal.contains(document.activeElement)).toBe(true);

    // Closed and opened again: the same link, no new request.
    fireEvent.keyDown(modal, { key: 'Escape' });
    fireEvent.click(shareButton());
    expect(within(dialog()).getByRole('link', { name: /Facebook/ })).toBeInTheDocument();
    expect(enableSharing).toHaveBeenCalledTimes(1);
  });

  it('says when the link could not be made, and tries again with Retry', async () => {
    enableSharing.mockRejectedValueOnce(new Error('500'));
    renderStory(NOT_SHARED);
    fireEvent.click(shareButton());
    await flush();

    const modal = dialog();
    expect(within(modal).getByRole('status')).toHaveTextContent(
      'The share link could not be generated. Please try again.',
    );
    const retry = within(modal).getByRole('button', { name: 'Retry' });
    expect(document.activeElement).toBe(retry);
    expect(within(modal).queryByRole('link')).toBeNull();

    const request = deferred();
    enableSharing.mockReturnValueOnce(request.promise);
    fireEvent.click(retry);
    expect(enableSharing).toHaveBeenCalledTimes(2);
    expect(within(modal).getByRole('status')).toHaveTextContent('Generating share link');
    expect(within(modal).queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(modal.contains(document.activeElement)).toBe(true);

    await act(async () => { request.resolve({ enabled: true, share_url: SHARE_URL }); });
    expect(within(modal).getByRole('link', { name: /Facebook/ })).toBeInTheDocument();
  });

  it('treats a response without a link as an error', async () => {
    enableSharing.mockResolvedValue({ enabled: true, share_url: null });
    renderStory(NOT_SHARED);
    fireEvent.click(shareButton());
    await flush();
    expect(within(dialog()).getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('is an accessible modal: labelled, focus inside and trapped, Escape returns the focus', () => {
    renderStory(SHARED);
    fireEvent.click(shareButton());
    const modal = dialog();
    expect(document.activeElement).toBe(modal);
    expect(screen.getByRole('heading', { level: 2, name: 'Share your 2026 in review' })).toBeInTheDocument();

    const close = within(modal).getByRole('button', { name: 'Close' });
    const copy = within(modal).getByRole('button', { name: 'Copy link' });
    // Tab on the last control goes to the first one; Shift+Tab on the first to the last.
    copy.focus();
    fireEvent.keyDown(copy, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(copy);

    // The story's keys do not move the slides behind the dialog.
    fireEvent.keyDown(copy, { key: 'ArrowRight' });
    expect(story()).toHaveAttribute('data-kind', 'intro');

    fireEvent.keyDown(copy, { key: 'Escape' });
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(shareButton());
    expect(shareButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes with its close button and a press on the backdrop', () => {
    renderStory(SHARED);
    fireEvent.click(shareButton());
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Close' }));
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(shareButton());

    fireEvent.click(shareButton());
    const backdrop = screen.getByTestId('share-backdrop');
    fireEvent.pointerDown(backdrop, { clientX: 300, clientY: 10, button: 0 });
    fireEvent.pointerUp(backdrop, { clientX: 300, clientY: 10 });
    fireEvent.click(backdrop);
    expect(dialog()).toBeNull();
    // The press was not a tap on the slide.
    expect(story()).toHaveAttribute('data-kind', 'intro');
  });

  it('pauses the story while it is open and resumes it when closed', () => {
    renderStory(SHARED);
    fireEvent.click(screen.getByRole('button', { name: 'Play the story' }));
    expect(story()).toHaveAttribute('data-playing', 'true');
    fireEvent.click(shareButton());
    expect(story()).toHaveAttribute('data-playing', 'false');
    fireEvent.keyDown(dialog(), { key: 'Escape' });
    expect(story()).toHaveAttribute('data-playing', 'true');
  });

  it('opens with motion at the full level too', () => {
    renderStory(SHARED, 'full');
    fireEvent.click(shareButton());
    expect(within(dialog()).getByRole('link', { name: /Facebook/ })).toBeInTheDocument();
  });

  it('copies the link and says so', async () => {
    const writeText = jest.fn(() => Promise.resolve());
    const { clipboard } = navigator;
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    try {
      renderStory(SHARED);
      fireEvent.click(shareButton());
      fireEvent.click(within(dialog()).getByRole('button', { name: 'Copy link' }));
      await flush();
      expect(writeText).toHaveBeenCalledWith(SHARE_URL);
      expect(within(dialog()).getByRole('status')).toHaveTextContent('Link copied');
    } finally {
      Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
    }
  });

  it('shows the link to copy by hand when the browser refuses to copy it', async () => {
    const { clipboard } = navigator;
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    document.execCommand = jest.fn(() => false);
    try {
      renderStory(SHARED);
      fireEvent.click(shareButton());
      fireEvent.click(within(dialog()).getByRole('button', { name: 'Copy link' }));
      await flush();
      expect(within(dialog()).getByRole('status')).toHaveTextContent(`Copy this link: ${SHARE_URL}`);
    } finally {
      Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
      delete document.execCommand;
    }
  });

  it('offers the device share sheet where the Web Share API exists', async () => {
    navigator.share = jest.fn(() => Promise.reject(Object.assign(new Error('cancel'), { name: 'AbortError' })));
    renderStory(SHARED);
    fireEvent.click(shareButton());
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Share with another app' }));
    await flush();
    expect(navigator.share).toHaveBeenCalledWith({
      title: 'My 2026 in review',
      text: expect.stringMatching(/^My 2026 in review: Badges earned: 14, .*#YearInReview$/),
      url: SHARE_URL,
    });
    // Dismissing the sheet changes nothing.
    expect(within(dialog()).getByRole('link', { name: /Facebook/ })).toBeInTheDocument();
  });
});
