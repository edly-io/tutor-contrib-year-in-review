import { getConfig, mergeConfig } from '@edx/frontend-platform';

import defaultToInstalledParagonTheme from './paragonTheme';

describe('defaultToInstalledParagonTheme', () => {
  afterEach(() => mergeConfig({ PARAGON_THEME_URLS: undefined }));

  it('makes frontend-platform load the installed Paragon and brand CSS when nothing is configured', () => {
    mergeConfig({ PARAGON_THEME_URLS: undefined });
    defaultToInstalledParagonTheme();
    expect(getConfig().PARAGON_THEME_URLS).toEqual({});
  });

  it('keeps the theme URLs a deployment configured', () => {
    const urls = { core: { url: 'https://cdn.example.com/core.css' }, defaults: { light: 'light' }, variants: {} };
    mergeConfig({ PARAGON_THEME_URLS: urls });
    defaultToInstalledParagonTheme();
    expect(getConfig().PARAGON_THEME_URLS).toBe(urls);
  });
});
