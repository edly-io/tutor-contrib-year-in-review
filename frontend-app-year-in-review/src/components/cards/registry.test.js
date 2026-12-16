import { getCardComponent, isStatEmpty, registerCard } from './registry';
import GenericCard from './GenericCard';
import NumberCard from './NumberCard';
import PairCard from './PairCard';
import { buildCells, monthStarts, summarize } from './HeatmapCard';
import { getStatIcon, registerStatIcon } from './icons';

describe('card registry', () => {
  it('picks by type, falls back to GenericCard', () => {
    expect(getCardComponent({ id: 'x', type: 'number' })).toBe(NumberCard);
    expect(getCardComponent({ id: 'x', type: 'nope' })).toBe(GenericCard);
    expect(getCardComponent({ id: 'feedback', type: 'pair' })).toBe(PairCard);
  });

  it('prefers a component registered for the stat id', () => {
    const Custom = () => null;
    registerCard({ id: 'special', component: Custom });
    expect(getCardComponent({ id: 'special', type: 'number' })).toBe(Custom);
  });

  it('rejects incomplete registrations', () => {
    expect(() => registerCard({ type: 'number' })).toThrow();
    expect(() => registerCard({ component: () => null })).toThrow();
  });

  it('uses the default emptiness rule, or the one registered with the card', () => {
    expect(isStatEmpty({ id: 'a', type: 'number', data: { value: 0 } })).toBe(true);
    expect(isStatEmpty({ id: 'a', type: 'radar', data: { axes: [] } })).toBe(false);
    registerCard({ type: 'radar', component: () => null, isEmpty: (stat) => !stat.data.axes.length });
    expect(isStatEmpty({ id: 'a', type: 'radar', data: { axes: [] } })).toBe(true);
    expect(isStatEmpty({ id: 'a', type: 'radar', data: { axes: [1] } })).toBe(false);
    registerCard({ id: 'always', component: () => null, isEmpty: () => true });
    expect(isStatEmpty({ id: 'always', type: 'number', data: { value: 3 } })).toBe(true);
    expect(isStatEmpty(null)).toBe(true);
  });
});

describe('stat icons', () => {
  it('picks by id, then type, and can be extended', () => {
    const Icon = () => null;
    expect(getStatIcon({ id: 'longest_streak', type: 'number' })).not.toBe(getStatIcon({ id: 'x', type: 'number' }));
    registerStatIcon({ type: 'radar', icon: Icon });
    expect(getStatIcon({ id: 'x', type: 'radar' })).toBe(Icon);
  });

  it('picks by illustration name between id and type', () => {
    const Icon = () => null;
    const mic = getStatIcon({ id: 'x', type: 'number', illustration: 'microphone' });
    expect(mic).not.toBe(getStatIcon({ id: 'x', type: 'number' }));
    expect(getStatIcon({ id: 'longest_streak', type: 'number', illustration: 'microphone' })).not.toBe(mic);
    registerStatIcon({ illustration: 'podium', icon: Icon });
    expect(getStatIcon({ id: 'x', type: 'number', illustration: 'podium' })).toBe(Icon);
    expect(getStatIcon({ id: 'x', type: 'pair' })).not.toBe(getStatIcon({ id: 'x', type: 'number' }));
  });
});

describe('buildCells', () => {
  it('covers the whole year with intensity levels and wave positions', () => {
    const cells = buildCells({ '2026-01-01': 1, '2026-03-02': 4 });
    const days = cells.filter((c) => c.level !== null);
    const padding = new Date(Date.UTC(2026, 0, 1)).getUTCDay();
    expect(days).toHaveLength(365);
    expect(cells.length - days.length).toBe(padding);
    expect(days.find((c) => c.iso === '2026-03-02').level).toBe(4);
    expect(days.find((c) => c.iso === '2026-01-01').level).toBe(1);
    expect(days.find((c) => c.iso === '2026-01-02').level).toBe(0);
    const first = days[0];
    expect(first).toMatchObject({ column: 0, row: padding, wave: padding });
    expect(days[7 - padding]).toMatchObject({ column: 1, row: 0, wave: 1 });
  });

  it('is empty without data', () => {
    expect(buildCells({})).toEqual([]);
  });

  it('finds the month columns and the summary', () => {
    const cells = buildCells({ '2026-01-01': 1 });
    const months = monthStarts(cells);
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ month: '2026-01', column: 0 });
    expect(summarize({ '2026-01-01': 1, '2026-01-05': 3, '2026-01-06': 0 }))
      .toEqual({ active: 2, busiest: { iso: '2026-01-05', count: 3 } });
  });
});
