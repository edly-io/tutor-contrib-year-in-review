import { isEmbedded, isInIframe } from './embed';

const fakeWindow = ({ search = '', framed = false, crossOrigin = false } = {}) => {
  const win = { location: { search } };
  win.self = win;
  Object.defineProperty(win, 'top', {
    get() {
      if (crossOrigin) { throw new DOMException('Blocked a frame', 'SecurityError'); }
      return framed ? {} : win;
    },
  });
  return win;
};

describe('isInIframe', () => {
  it('is false for a top-level page', () => {
    expect(isInIframe(fakeWindow())).toBe(false);
    expect(isInIframe(window)).toBe(false);
  });

  it('is true inside a same-origin iframe', () => {
    expect(isInIframe(fakeWindow({ framed: true }))).toBe(true);
  });

  it('is true when the parent is cross-origin (reading top throws)', () => {
    expect(isInIframe(fakeWindow({ crossOrigin: true }))).toBe(true);
  });
});

describe('isEmbedded', () => {
  it('follows the iframe detection without an embed parameter', () => {
    expect(isEmbedded(fakeWindow())).toBe(false);
    expect(isEmbedded(fakeWindow({ framed: true }))).toBe(true);
  });

  it.each(['?embed=1', '?embed=true', '?embed', '?view=story&embed=1'])('is forced on by %s', (search) => {
    expect(isEmbedded(fakeWindow({ search }))).toBe(true);
  });

  it('is forced off by ?embed=0, even in an iframe', () => {
    expect(isEmbedded(fakeWindow({ search: '?embed=0', framed: true }))).toBe(false);
  });
});
