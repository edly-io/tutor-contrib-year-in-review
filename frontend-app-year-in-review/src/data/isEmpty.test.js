import isEmpty, { isEmptyData } from './isEmpty';

describe('isEmpty', () => {
  it.each([
    ['no stat', undefined],
    ['no data', { data: null }],
    ['empty data', { data: {} }],
    ['value 0', { data: { value: 0 } }],
    ['empty value', { data: { value: '' } }],
    ['value 0 and no items', { data: { value: 0, items: [] } }],
    ['no value and empty items', { data: { items: [] } }],
    ['all-zero values', { data: { labels: ['a', 'b'], values: [0, 0] } }],
    ['an all-zero pair', { data: { values: [{ label: 'given', value: 0 }, { label: 'received', value: 0 }] } }],
    ['a pair without numbers', { data: { values: [{ label: 'given', value: '3' }, { label: 'received' }] } }],
    ['no values', { data: { labels: [], values: [] } }],
    ['no days', { data: { days: {} } }],
    ['only zero days', { data: { days: { '2026-01-01': 0 } } }],
  ])('is empty with %s', (_, stat) => {
    expect(isEmpty(stat)).toBe(true);
  });

  it.each([
    ['a value', { data: { value: 3 } }],
    ['a text value', { data: { value: 'Gold', label: 'Badge' } }],
    ['a count with no items listed', { data: { value: 2, items: [] } }],
    ['items', { data: { value: 0, items: [{ label: 'x' }] } }],
    ['one non-zero bar', { data: { labels: ['a', 'b'], values: [0, 1] } }],
    ['a pair with one non-zero part', { data: { values: [{ label: 'given', value: 0 }, { label: 'received', value: 2 }] } }],
    ['one active day', { data: { days: { '2026-01-01': 0, '2026-01-02': 2 } } }],
    ['an unknown shape', { data: { axes: [1] } }],
  ])('is not empty with %s', (_, stat) => {
    expect(isEmpty(stat)).toBe(false);
  });

  it('mirrors Python truthiness for non-dict data', () => {
    expect(isEmptyData([])).toBe(true);
    expect(isEmptyData([1])).toBe(false);
    expect(isEmptyData(5)).toBe(false);
  });
});
