import { getConfig } from '@edx/frontend-platform';

import { fetchYearInReview } from '../data/api';
import { applyFixture, fixtureReview, SAMPLE_IMAGE_URL } from './fixture';

jest.mock('@edx/frontend-platform/auth', () => ({ setAuthenticatedUser: jest.fn() }));

describe('dev fixture', () => {
  it('has built-in and custom stats, each with a summary', () => {
    const review = fixtureReview();
    expect(review.available).toBe(true);
    expect(review.stats.map((stat) => stat.id)).toEqual(expect.arrayContaining(['speeches_given', 'mentor_badge']));
    review.stats.forEach((stat) => expect(stat.summary.label).toBe(stat.title));
  });

  it('has variants for screenshots', () => {
    const params = (query) => new URLSearchParams(query);
    expect(fixtureReview(params('fixture=empty')).stats).toEqual([]);
    expect(fixtureReview(params('fixture=pending')).pending).toEqual(['library_publishes']);
    expect(fixtureReview(params('theme=maroon&animations=off')).theme).toMatchObject({ primary: '#772432', animations: 'off' });
    const withImage = fixtureReview(params('image=1')).stats.find((stat) => stat.id === 'courses_passed');
    expect(withImage.background_image).toBe(SAMPLE_IMAGE_URL);
  });

  it('changes the initialize options: no login, sample config and review', async () => {
    const configure = jest.fn();
    const options = { requireAuthenticatedUser: true, handlers: { config: configure } };
    applyFixture(options);
    expect(options.requireAuthenticatedUser).toBe(false);
    options.handlers.config();
    expect(configure).toHaveBeenCalled();
    expect(getConfig().SITE_NAME).toBe('Open Campus');
    expect(getConfig().LOGO_WHITE_URL).toMatch(/^data:image\/svg\+xml,/);
    expect((await fetchYearInReview()).year).toBe(fixtureReview().year);
  });

  it('switches the page to right-to-left once i18n has set the direction', async () => {
    window.history.pushState({}, '', '/?fixture=1&dir=rtl');
    const options = { handlers: {} };
    applyFixture(options);
    document.documentElement.setAttribute('dir', 'ltr'); // what i18n does for English
    await options.handlers.ready();
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    document.documentElement.removeAttribute('dir');
    window.history.pushState({}, '', '/');
  });
});
