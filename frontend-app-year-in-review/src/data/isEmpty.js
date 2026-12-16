const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/**
 * Whether a stat's `data` has nothing to show; such a stat gets no card. Mirrors
 * `BaseStat.is_empty()` of the backend (which already drops these), for stats that come from
 * elsewhere: no data, `value` 0 or empty with no `items`, all-zero `values` (bars, and pairs:
 * `values` of `{ label, value }`), no non-zero `days` (heatmap). Other shapes count as not empty.
 */
export function isEmptyData(data) {
  if (data === null || data === undefined || data === false || data === 0 || data === '') { return true; }
  if (Array.isArray(data)) { return data.length === 0; }
  if (!isPlainObject(data)) { return false; }
  if (Object.keys(data).length === 0) { return true; }
  if ('items' in data) { return !(data.items && data.items.length) && !data.value; }
  if ('values' in data) {
    const values = Array.isArray(data.values) ? data.values : [];
    if (values.length && values.every(isPlainObject)) { // a pair: [{ label, value }, ...]
      return !values.some((part) => typeof part.value === 'number' && part.value !== 0);
    }
    return !values.some(Boolean);
  }
  if ('days' in data) { return !Object.values(data.days || {}).some(Boolean); }
  if ('value' in data) { return [null, undefined, '', 0, false].includes(data.value); }
  return false;
}

export default function isEmpty(stat) {
  return !stat || isEmptyData(stat.data);
}
