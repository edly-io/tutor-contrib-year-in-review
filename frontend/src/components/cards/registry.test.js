import { getCardComponent, registerCard } from './registry';
import GenericCard from './GenericCard';
import NumberCard from './NumberCard';
import { buildCells } from './HeatmapCard';

describe('card registry', () => {
  it('picks by type, falls back to GenericCard', () => {
    expect(getCardComponent({ id: 'x', type: 'number' })).toBe(NumberCard);
    expect(getCardComponent({ id: 'x', type: 'nope' })).toBe(GenericCard);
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
});

describe('buildCells', () => {
  it('covers the whole year with intensity levels', () => {
    const cells = buildCells({ '2026-01-01': 1, '2026-03-02': 4 });
    const days = cells.filter((c) => c.level !== null);
    expect(days).toHaveLength(365);
    expect(cells.length - days.length).toBe(new Date(Date.UTC(2026, 0, 1)).getUTCDay());
    expect(days.find((c) => c.iso === '2026-03-02').level).toBe(4);
    expect(days.find((c) => c.iso === '2026-01-01').level).toBe(1);
    expect(days.find((c) => c.iso === '2026-01-02').level).toBe(0);
  });

  it('is empty without data', () => {
    expect(buildCells({})).toEqual([]);
  });
});
