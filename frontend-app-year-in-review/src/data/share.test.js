import {
  buildPostText, canShareNatively, copyText, facebookShareUrl, MAX_POST_LENGTH, xShareUrl,
} from './share';

const PAGE = 'https://lms.example.com/year-in-review/shared/5f0c1c9e-8d1e-4c1b-9a43-6e2f4b7d9a10/';

describe('share links', () => {
  it('encode the public page URL and the post text', () => {
    expect(facebookShareUrl(PAGE)).toBe(
      'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Flms.example.com%2Fyear-in-review%2Fshared%2F5f0c1c9e-8d1e-4c1b-9a43-6e2f4b7d9a10%2F',
    );
    const x = new URL(xShareUrl({ text: 'My 2026 in review: Badges: 14 & more #YearInReview', url: PAGE }));
    expect(x.origin + x.pathname).toBe('https://x.com/intent/post');
    expect(x.searchParams.get('text')).toBe('My 2026 in review: Badges: 14 & more #YearInReview');
    expect(x.searchParams.get('url')).toBe(PAGE);
    expect(xShareUrl({ text: 'a&b #c', url: PAGE })).toContain('text=a%26b%20%23c&url=');
  });
});

describe('buildPostText', () => {
  it('lists the totals after the prefix, then the suffix', () => {
    expect(buildPostText({
      prefix: 'My 2026 in review:', totals: ['Badges: 14', 'Speeches: 9'], suffix: '#YearInReview',
    })).toBe('My 2026 in review: Badges: 14, Speeches: 9 #YearInReview');
  });

  it('keeps whole totals, in order, within the length', () => {
    const totals = Array.from({ length: 20 }, (_, i) => `Stat number ${i}: ${i * 1000}`);
    const text = buildPostText({ prefix: 'My 2026 in review:', totals, suffix: '#YearInReview' });
    expect(text.length).toBeLessThanOrEqual(MAX_POST_LENGTH);
    expect(text).toMatch(/^My 2026 in review: Stat number 0: 0, Stat number 1: 1000, .* #YearInReview$/);
    expect(text).not.toContain('Stat number 19');
    // A long total stops the list: later, shorter ones are not picked instead.
    expect(buildPostText({
      prefix: 'P:', totals: ['a: 1', 'x'.repeat(300), 'b: 2'], maxLength: 50,
    })).toBe('P: a: 1');
  });

  it('is the prefix alone (without its colon) when there are no totals', () => {
    expect(buildPostText({ prefix: 'My 2026 in review:', totals: [], suffix: '#YearInReview' }))
      .toBe('My 2026 in review #YearInReview');
    expect(buildPostText({ prefix: 'My 2026 in review:' })).toBe('My 2026 in review');
  });
});

describe('copyText', () => {
  const { clipboard } = navigator;
  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
    delete document.execCommand;
  });

  it('uses the Clipboard API', async () => {
    const writeText = jest.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await expect(copyText('hello')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('falls back to a hidden text area when the Clipboard API is missing or refused', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true,
    });
    let copied = null;
    document.execCommand = jest.fn(() => {
      copied = document.activeElement.value;
      return true;
    });
    await expect(copyText('fallback')).resolves.toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith('copy');
    expect(copied).toBe('fallback');
    expect(document.querySelector('textarea')).toBeNull();

    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    document.execCommand = jest.fn(() => false);
    await expect(copyText('nope')).resolves.toBe(false);
  });
});

describe('canShareNatively', () => {
  afterEach(() => { delete navigator.share; });

  it('is true only with the Web Share API', () => {
    expect(canShareNatively()).toBe(false);
    navigator.share = jest.fn();
    expect(canShareNatively()).toBe(true);
  });
});
