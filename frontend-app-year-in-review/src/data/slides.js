/**
 * The story: an intro slide, one slide per stat (in API order) and, when there are stats, a summary
 * slide. Each slide has a `key` (stable across polls, so the story stays on the same slide when
 * pending stats arrive), a `kind` (`intro`, `stat` or `summary`) and the `tone` of its background
 * (`dark`, or for the summary the tone of the theme's background).
 */
export const INTRO_KEY = 'intro';
export const SUMMARY_KEY = 'summary';

export function buildSlides(stats = [], { summaryTone = 'light' } = {}) {
  const slides = [{ key: INTRO_KEY, kind: 'intro', tone: 'dark' }];
  stats.forEach((stat, index) => {
    slides.push({
      key: `stat:${stat.id}`, kind: 'stat', tone: 'dark', stat, position: index,
    });
  });
  if (stats.length) { slides.push({ key: SUMMARY_KEY, kind: 'summary', tone: summaryTone }); }
  return slides;
}

const isUsableValue = (value) => (typeof value === 'number' && Number.isFinite(value))
  || (typeof value === 'string' && value.trim() !== '');

const summaryParts = (parts) => (Array.isArray(parts)
  ? parts.filter((part) => part && typeof part.label === 'string'
    && typeof part.value === 'number' && Number.isFinite(part.value))
    .map((part) => ({ label: part.label, value: part.value }))
  : []);

/**
 * Lines of the summary slide: the `summary` of each stat (`{label, value, unit?, parts?}`, set by
 * the backend for built-in and custom stats alike), in the stats' order. Stats without one are left
 * out. `parts` (pairs: `[{ label, value }]`) are shown part by part, `value` is their text form.
 */
export function collectSummaries(stats = []) {
  return stats
    .filter((stat) => stat?.summary && typeof stat.summary === 'object'
      && typeof stat.summary.label === 'string' && stat.summary.label.trim()
      && isUsableValue(stat.summary.value))
    .map((stat) => {
      const parts = summaryParts(stat.summary.parts);
      return {
        id: stat.id,
        type: stat.type,
        label: stat.summary.label,
        value: stat.summary.value,
        unit: typeof stat.summary.unit === 'string' && stat.summary.unit ? stat.summary.unit : null,
        ...(parts.length ? { parts } : {}),
      };
    });
}

/**
 * Seconds a slide stays before the story moves on, from the `storyTimer` options (see
 * `src/animations/defaults.js`): by stat id, then stat type, then `default`; `intro` and `summary`
 * for those slides. 0 (the summary's default) means the slide stays until the user moves on.
 */
export function slideDuration(slide, timer = {}) {
  const pick = (...keys) => {
    const key = keys.find((k) => k && Number.isFinite(timer[k]));
    return key ? Math.max(0, timer[key]) : 0;
  };
  if (!slide) { return 0; }
  if (slide.kind === 'intro') { return pick('intro', 'default'); }
  if (slide.kind === 'summary') { return pick('summary'); }
  return pick(slide.stat?.id && `id:${slide.stat.id}`, slide.stat?.type, 'default');
}

/** Whether the story plays by itself at this motion level (`storyTimer.autoplay*` options). */
export function autoplayDefault(timer = {}, level = 'full') {
  if (level === 'full') { return timer.autoplay !== false; }
  if (level === 'reduced') { return timer.autoplayReduced === true; }
  return timer.autoplayOff === true;
}
