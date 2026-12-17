import React from 'react';
import {
  act, fireEvent, render, screen, within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { mergeConfig } from '@edx/frontend-platform';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { AppContext } from '@edx/frontend-platform/react';

import App from './App';
import { enableSharing, fetchSharedYearInReview, fetchYearInReview } from './data/api';

jest.mock('./data/api', () => ({
  fetchYearInReview: jest.fn(),
  fetchSharedYearInReview: jest.fn(),
  enableSharing: jest.fn(),
}));
jest.mock('@edx/frontend-platform/auth', () => ({
  ...jest.requireActual('@edx/frontend-platform/auth'),
  getLoginRedirectUrl: jest.fn((url) => `http://lms.test/login?next=${encodeURIComponent(url)}`),
}));
jest.mock('@edx/frontend-platform/analytics', () => ({ sendPageEvent: jest.fn() }));
jest.mock('./illustrations', () => ({ ...jest.requireActual('./illustrations'), Illustration: () => null }));
jest.mock('./data/embed', () => ({ isEmbedded: jest.fn(() => false) }));
jest.mock('@openedx/frontend-plugin-framework', () => ({
  PluginSlot: ({ children }) => children || null,
}));
jest.mock('@edx/frontend-component-header', () => function SiteHeader() { return <div data-testid="site-header" />; });
jest.mock('@edx/frontend-component-footer', () => ({
  FooterSlot: function SiteFooter() { return <div data-testid="site-footer" />; },
}));

const SHARE_ID = '5f0c1c9e-8d1e-4c1b-9a43-6e2f4b7d9a10';
const stats = [
  {
    id: 'badges_earned',
    type: 'number',
    audience: 'learner',
    title: 'Badges earned',
    data: { value: 14 },
    summary: { label: 'Badges earned', value: 14 },
  },
];
const sharedReview = {
  available: true, public: true, year: 2026, owner: { first_name: 'Alex' }, stats, pending: [], theme: { animations: 'off' },
};
const ownReview = {
  available: true,
  year: 2026,
  stats,
  pending: [],
  theme: { animations: 'off' },
  share: { available: true, enabled: true, share_url: `https://lms.test/year-in-review/shared/${SHARE_ID}/` },
};

const renderApp = (path, authenticatedUser) => render(
  <IntlProvider locale="en">
    <AppContext.Provider value={{ authenticatedUser, config: {} }}>
      <MemoryRouter initialEntries={[path]}><App /></MemoryRouter>
    </AppContext.Provider>
  </IntlProvider>,
);
const flush = () => act(async () => { await Promise.resolve(); });
const shareButton = () => screen.queryByRole('button', { name: 'Share your year in review' });
const goToSummary = () => fireEvent.keyDown(screen.getByRole('region', { name: /year in review$/ }), { key: 'End' });

describe('App routes', () => {
  const { location } = window;
  let assign;

  beforeEach(() => {
    mergeConfig({ SITE_NAME: 'My Campus', LOGO_URL: '/logo.svg' });
    fetchYearInReview.mockReset().mockResolvedValue(ownReview);
    fetchSharedYearInReview.mockReset().mockResolvedValue(sharedReview);
    enableSharing.mockReset();
    assign = jest.fn();
    delete window.location;
    window.location = { ...location, href: 'http://apps.test/year-in-review/', assign };
  });

  afterEach(() => { window.location = location; });

  it('shows a shared review without a login: owner first name, no share button, a link to one\'s own', async () => {
    renderApp(`/shared/${SHARE_ID}`, null);
    await flush();

    expect(assign).not.toHaveBeenCalled();
    expect(fetchSharedYearInReview).toHaveBeenCalledWith(SHARE_ID);
    expect(fetchYearInReview).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { level: 1, name: 'Alex\'s 2026 in review' })).toBeInTheDocument();
    expect(screen.getByText('Here is how Alex\'s year went.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Alex\'s year in review' })).toBeInTheDocument();
    expect(screen.getByTestId('site-header')).toBeInTheDocument();

    expect(shareButton()).toBeNull();
    goToSummary();
    const summary = screen.getByRole('group', { name: /Alex's 2026 at a glance/ });
    expect(shareButton()).toBeNull();
    expect(within(summary).getByRole('link', { name: 'See your own year in review' })).toHaveAttribute('href', '/');
  });

  it('never shows the visitor\'s name on someone else\'s review', async () => {
    fetchSharedYearInReview.mockResolvedValue({ ...sharedReview, owner: { first_name: null } });
    renderApp(`/shared/${SHARE_ID}`, { username: 'visitor', name: 'Vera Visitor' });
    await flush();
    expect(screen.getByRole('heading', { level: 1, name: 'A 2026 in review' })).toBeInTheDocument();
    expect(screen.getByText('Here is how the year went.')).toBeInTheDocument();
    expect(screen.queryByText(/Vera/)).toBeNull();
  });

  it('says when a review is not shared', async () => {
    fetchSharedYearInReview.mockResolvedValue({ available: false, public: true });
    renderApp(`/shared/${SHARE_ID}`, null);
    await flush();
    expect(screen.getByText('This year in review is not shared, or is no longer available.')).toBeInTheDocument();
  });

  it('sends anonymous visitors of the own-review page to the login', () => {
    renderApp('/', null);
    expect(assign).toHaveBeenCalledWith(`http://lms.test/login?next=${encodeURIComponent('http://apps.test/year-in-review/')}`);
    expect(fetchYearInReview).not.toHaveBeenCalled();
  });

  it('shows the share button in the owner\'s toolbar, next to the sound button', async () => {
    renderApp('/', { username: 'alex', name: 'Alex Rivera' });
    await flush();
    expect(assign).not.toHaveBeenCalled();
    const button = shareButton();
    expect(button).toHaveAttribute('data-yir-control');
    expect(button.closest('.yir-story__toolbar')).not.toBeNull();
    fireEvent.click(button);
    const dialog = screen.getByRole('dialog', { name: 'Share your 2026 in review' });
    // Already shared: the buttons at once, no request.
    expect(within(dialog).getByRole('link', { name: /Share on Facebook/ })).toBeInTheDocument();
    expect(enableSharing).not.toHaveBeenCalled();
    goToSummary();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('has no share button when sharing is not available, or the API says nothing about it', async () => {
    fetchYearInReview.mockResolvedValue({ ...ownReview, share: { available: false, enabled: false, share_url: null } });
    const { unmount } = renderApp('/', { username: 'alex' });
    await flush();
    expect(screen.getByRole('button', { name: /Pause the story|Play the story/ })).toBeInTheDocument();
    expect(shareButton()).toBeNull();
    unmount();
    fetchYearInReview.mockResolvedValue({ ...ownReview, share: undefined });
    renderApp('/', { username: 'alex' });
    await flush();
    expect(shareButton()).toBeNull();
  });
});
