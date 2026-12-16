import {
  contrastText, lightSlideTone, luminance, parseColor, themeAnimations, themeToCssVars,
} from './theme';

describe('themeToCssVars', () => {
  it('maps each color to its CSS variable, with a token text color that contrasts', () => {
    expect(themeToCssVars({
      primary: '#772432', accent: '#F2DF74', background: '#fff', text: '#111', logo_url: '/logo.svg', animations: 'off',
    })).toEqual({
      '--yir-primary': '#772432',
      '--yir-accent': '#F2DF74',
      '--yir-bg': '#fff',
      '--yir-text': '#111',
      '--yir-on-primary': 'var(--pgn-color-white)',
      '--yir-on-accent': 'var(--pgn-color-gray-900)',
      '--yir-surface': 'color-mix(in srgb, var(--yir-text) 5%, var(--yir-bg))',
      '--yir-border': 'color-mix(in srgb, var(--yir-text) 14%, transparent)',
      '--yir-muted': 'color-mix(in srgb, var(--yir-text) 72%, var(--yir-bg))',
    });
  });

  it('sets nothing for a missing or empty theme, so the brand tokens apply', () => {
    expect(themeToCssVars(undefined)).toEqual({});
    expect(themeToCssVars({})).toEqual({});
    expect(themeToCssVars({ primary: '  ' })).toEqual({});
  });

  it('derives the text color from the background when only the background is set', () => {
    expect(themeToCssVars({ background: '#0b0b0b' })).toMatchObject({
      '--yir-bg': '#0b0b0b', '--yir-text': 'var(--pgn-color-white)',
    });
  });

  it('keeps colors it cannot parse, without a contrast color', () => {
    expect(themeToCssVars({ primary: 'rebeccapurple' })).toEqual({ '--yir-primary': 'rebeccapurple' });
  });
});

describe('color helpers', () => {
  it('parses hex and rgb colors', () => {
    expect(parseColor('#abc')).toEqual([170, 187, 204]);
    expect(parseColor('#772432ff')).toEqual([119, 36, 50]);
    expect(parseColor('rgb(10, 20, 30)')).toEqual([10, 20, 30]);
    expect(parseColor('rgba(100%, 0%, 0%, .5)')).toEqual([255, 0, 0]);
    expect(parseColor('hsl(10, 50%, 50%)')).toBeNull();
    expect(parseColor('#12345')).toBeNull();
  });

  it('computes luminance and the contrasting token', () => {
    expect(luminance('#000')).toBe(0);
    expect(luminance('#fff')).toBeCloseTo(1);
    expect(contrastText('#000')).toBe('var(--pgn-color-white)');
    expect(contrastText('#fff')).toBe('var(--pgn-color-gray-900)');
    expect(contrastText('navy')).toBeNull();
  });

  it('reads the animations level', () => {
    expect(themeAnimations({ animations: 'reduced' })).toBe('reduced');
    expect(themeAnimations({ animations: 'wild' })).toBeUndefined();
    expect(themeAnimations(undefined)).toBeUndefined();
  });
});

describe('lightSlideTone', () => {
  it('is light unless the theme background is dark', () => {
    expect(lightSlideTone(undefined)).toBe('light');
    expect(lightSlideTone({ background: '#FBF7EE' })).toBe('light');
    expect(lightSlideTone({ background: '#101820' })).toBe('dark');
    expect(lightSlideTone({ background: 'navy' })).toBe('light');
  });
});
