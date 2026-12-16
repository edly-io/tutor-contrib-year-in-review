import {
  autoplayDefault, buildSlides, collectSummaries, slideDuration,
} from './slides';
import DEFAULT_ANIMATIONS from '../animations/defaults';

const timer = DEFAULT_ANIMATIONS.storyTimer;

describe('buildSlides', () => {
  it('is the intro, one slide per stat in order, then the summary', () => {
    const slides = buildSlides([{ id: 'a', type: 'number' }, { id: 'b', type: 'bars' }], { summaryTone: 'dark' });
    expect(slides.map((s) => [s.key, s.kind, s.tone])).toEqual([
      ['intro', 'intro', 'dark'], ['stat:a', 'stat', 'dark'], ['stat:b', 'stat', 'dark'], ['summary', 'summary', 'dark'],
    ]);
    expect(slides[2].position).toBe(1);
  });

  it('has no summary without stats', () => {
    expect(buildSlides([]).map((s) => s.kind)).toEqual(['intro']);
  });
});

describe('collectSummaries', () => {
  it('keeps the parts of a pair summary, dropping unusable ones', () => {
    expect(collectSummaries([{
      id: 'feedback',
      type: 'pair',
      summary: {
        label: 'Feedback',
        value: '12 given · 8 received',
        parts: [{ label: 'given', value: 12 }, { label: 'received', value: 8 }, { label: 'x', value: 'y' }, null],
      },
    }])).toEqual([{
      id: 'feedback',
      type: 'pair',
      label: 'Feedback',
      value: '12 given · 8 received',
      unit: null,
      parts: [{ label: 'given', value: 12 }, { label: 'received', value: 8 }],
    }]);
  });

  it('takes every stat summary, custom stats included, and skips missing or unusable ones', () => {
    expect(collectSummaries([
      { id: 'active_days', type: 'number', summary: { label: 'Active days', value: 42, unit: 'days' } },
      { id: 'speeches_given', type: 'radar', summary: { label: 'Speeches given', value: 9 } },
      { id: 'badge', type: 'highlight', summary: { label: 'Badge', value: 'Gold', unit: '' } },
      { id: 'none', type: 'number', summary: null },
      { id: 'blank', type: 'number', summary: { label: '', value: 3 } },
      { id: 'nan', type: 'number', summary: { label: 'x', value: Number.NaN } },
      { id: 'missing', type: 'number' },
    ])).toEqual([
      {
        id: 'active_days', type: 'number', label: 'Active days', value: 42, unit: 'days',
      },
      {
        id: 'speeches_given', type: 'radar', label: 'Speeches given', value: 9, unit: null,
      },
      {
        id: 'badge', type: 'highlight', label: 'Badge', value: 'Gold', unit: null,
      },
    ]);
  });
});

describe('slideDuration', () => {
  it('reads the duration by stat id, then type, then default', () => {
    const custom = { ...timer, 'id:active_days': 3, radar: 4 };
    expect(slideDuration({ kind: 'intro' }, custom)).toBe(timer.intro);
    expect(slideDuration({ kind: 'summary' }, custom)).toBe(0);
    expect(slideDuration({ kind: 'stat', stat: { id: 'active_days', type: 'number' } }, custom)).toBe(3);
    expect(slideDuration({ kind: 'stat', stat: { id: 'x', type: 'radar' } }, custom)).toBe(4);
    expect(slideDuration({ kind: 'stat', stat: { id: 'x', type: 'bars' } }, custom)).toBe(timer.bars);
    expect(slideDuration({ kind: 'stat', stat: { id: 'x', type: 'unknown' } }, custom)).toBe(timer.default);
    expect(slideDuration(undefined, custom)).toBe(0);
    expect(slideDuration({ kind: 'stat', stat: { id: 'x', type: 'y' } }, {})).toBe(0);
  });
});

describe('autoplayDefault', () => {
  it('plays by itself with full motion only, unless configured otherwise', () => {
    expect(autoplayDefault(timer, 'full')).toBe(true);
    expect(autoplayDefault(timer, 'reduced')).toBe(false);
    expect(autoplayDefault(timer, 'off')).toBe(false);
    expect(autoplayDefault({ autoplay: false }, 'full')).toBe(false);
    expect(autoplayDefault({ autoplayReduced: true }, 'reduced')).toBe(true);
    expect(autoplayDefault({ autoplayOff: true }, 'off')).toBe(true);
  });
});
