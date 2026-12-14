const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/**
 * Merges animation overrides over a base set, element by element and label by label:
 *
 * - `{ card: { hover: { y: -8 } } }` replaces only the card's `hover` (other labels are kept);
 * - `{ card: { hover: null } }` removes that label (no hover motion);
 * - `{ card: null }` (or `false`) turns the card's motion off;
 * - a new name (e.g. for a plugin's own card) is added.
 *
 * Anything that is not an object is ignored, so a bad setting cannot break the page.
 */
export default function mergeAnimations(base, ...overrides) {
  const result = { ...base };
  overrides.filter(isPlainObject).forEach((override) => {
    Object.entries(override).forEach(([name, value]) => {
      if (value === null || value === false) {
        result[name] = null;
      } else if (isPlainObject(value)) {
        const merged = { ...(isPlainObject(result[name]) ? result[name] : {}), ...value };
        Object.keys(merged).forEach((label) => {
          if (merged[label] === null) { delete merged[label]; }
        });
        result[name] = merged;
      }
    });
  });
  return result;
}
