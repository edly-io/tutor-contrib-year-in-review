import pickLogo from './logo';

const config = { LOGO_URL: '/logo.svg', LOGO_WHITE_URL: '/logo-white.svg' };

describe('pickLogo', () => {
  it('uses the white platform logo on dark backgrounds and the regular one on light ones', () => {
    expect(pickLogo({ config, tone: 'dark' })).toEqual({ src: '/logo-white.svg', plate: null });
    expect(pickLogo({ config, tone: 'light' })).toEqual({ src: '/logo.svg', plate: null });
  });

  it('prefers the theme logo when set', () => {
    expect(pickLogo({ theme: { logo_url: ' https://cdn.example.com/l.svg ' }, config, tone: 'dark' }))
      .toEqual({ src: 'https://cdn.example.com/l.svg', plate: null });
    expect(pickLogo({ theme: { logo_url: '' }, config, tone: 'light' }).src).toBe('/logo.svg');
  });

  it('puts the regular logo on a light plate on dark backgrounds when there is no real white logo', () => {
    // Tutor sets LOGO_WHITE_URL to the regular logo unless a white one is given.
    expect(pickLogo({ config: { LOGO_URL: '/logo.png', LOGO_WHITE_URL: '/logo.png' }, tone: 'dark' }))
      .toEqual({ src: '/logo.png', plate: 'light' });
    expect(pickLogo({ config: { LOGO_URL: '/logo.png' }, tone: 'dark' })).toEqual({ src: '/logo.png', plate: 'light' });
  });

  it('puts a white-only logo on a dark plate on light backgrounds, and has nothing without logos', () => {
    expect(pickLogo({ config: { LOGO_WHITE_URL: '/w.svg' }, tone: 'light' })).toEqual({ src: '/w.svg', plate: 'dark' });
    expect(pickLogo({ config: {}, tone: 'dark' })).toBeNull();
    expect(pickLogo({ config: {}, tone: 'light' })).toBeNull();
    expect(pickLogo()).toBeNull();
  });
});
