/**
 * Development fixture mode: `?fixture=1` renders the page with sample data, without an LMS or a
 * login, e.g. to look at the story or take screenshots with `npm start`. Only loaded when
 * `process.env.NODE_ENV !== 'production'` (see src/index.jsx): never part of a production build.
 *
 * Parameters (all optional):
 *   fixture=empty     no stats            fixture=pending  a stat still being computed
 *   theme=maroon      a custom THEME      animations=reduced|off   the theme's motion level
 *   image=broken      a stat whose background_image fails (falls back to its illustration)
 *   image=1           a stat with a background_image (SAMPLE_IMAGE_URL)
 *   dir=rtl           right-to-left page  user=anonymous   no user name
 */
import { mergeConfig } from '@edx/frontend-platform';
import { setAuthenticatedUser } from '@edx/frontend-platform/auth';

import { overrideReviewSource } from '../data/api';

const YEAR = 2026;

// A neutral sample wordmark (not a real platform's logo), dark and white.
const wordmark = (color) => `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="172" height="36" viewBox="0 0 172 36"><circle cx="18" cy="18" r="15" fill="none" stroke="${color}" stroke-width="5"/><circle cx="18" cy="18" r="5" fill="${color}"/><text x="42" y="25" font-family="Arial, sans-serif" font-size="19" font-weight="700" textLength="126" lengthAdjust="spacingAndGlyphs" fill="${color}">Open Campus</text></svg>`,
)}`;

// A stat picture for `image=1`. The `.invalid` domain never resolves: in a browser the picture
// fails and the slide falls back to its illustration, unless the test harness serves this URL
// (the screenshot script does, with a sample picture).
export const SAMPLE_IMAGE_URL = 'https://images.fixture.invalid/sample-photo.svg';

/** Small deterministic pseudo-random numbers. */
function random(seed) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

function activityDays() {
  const next = random(7);
  const days = {};
  for (let t = Date.UTC(YEAR, 0, 1); t <= Date.UTC(YEAR, 11, 31); t += 86400000) {
    const date = new Date(t);
    const weekend = [0, 6].includes(date.getUTCDay());
    const season = 0.12 + 0.18 * Math.sin((date.getUTCMonth() / 11) * Math.PI);
    if (next() < season + (weekend ? 0.08 : 0)) {
      days[date.toISOString().slice(0, 10)] = 1 + Math.floor(next() * 6);
    }
  }
  return days;
}

const summary = (stat) => {
  const { data } = stat;
  if (stat.type === 'pair') { // as the backend: every part, as text and as parts
    const parts = data.values.map(({ label, value }) => ({ label, value }));
    return { label: stat.title, value: parts.map((p) => `${p.value} ${p.label}`).join(' · '), parts };
  }
  let { value } = data;
  if (value === undefined && data.values) { value = data.values.reduce((a, b) => a + b, 0); }
  if (value === undefined && data.days) { value = Object.values(data.days).reduce((a, b) => a + b, 0); }
  return { label: stat.title, value, ...(data.unit ? { unit: data.unit } : {}) };
};

export function fixtureReview(params = new URLSearchParams()) {
  const days = activityDays();
  const months = Array.from({ length: 12 }, (_, i) => `${YEAR}-${String(i + 1).padStart(2, '0')}`);
  const perMonth = months.map((month) => Object.entries(days)
    .filter(([iso]) => iso.startsWith(month)).reduce((sum, [, count]) => sum + count, 0));
  const busiest = perMonth.indexOf(Math.max(...perMonth));
  const stat = (id, type, title, data, extra = {}) => ({
    id, type, title, data, audience: 'learner', description: '', background_image: null, ...extra,
  });
  let stats = [
    stat('courses_enrolled', 'list', 'Courses you joined', {
      value: 7,
      items: ['Public Speaking Basics', 'Data Literacy 101', 'Design Thinking', 'Intro to Python',
        'Leading Teams', 'Writing for the Web', 'Climate Science'].map((label, i) => ({ id: `course-v1:Org+C${i}+${YEAR}`, label })),
    }),
    stat('units_completed', 'number', 'Learning activities completed', { value: 1284 }),
    stat('courses_passed', 'number', 'Courses passed', { value: 4 }),
    stat('certificates_earned', 'number', 'Certificates earned', { value: 3 }),
    stat('active_days', 'number', 'Days you learned', { value: Object.keys(days).length, unit: 'days' }),
    stat('longest_streak', 'number', 'Longest learning streak', {
      value: 12, unit: 'days', start: `${YEAR}-03-02`, end: `${YEAR}-03-13`,
    }),
    stat('activity_by_month', 'bars', 'Your year, month by month', {
      labels: months, values: perMonth, highlight_index: busiest,
    }, { description: 'Learning activities completed each month.' }),
    stat('activity_heatmap', 'heatmap', 'Your learning calendar', { days }),
    stat('speeches_given', 'number', 'Speeches given', { value: 9 }, {
      description: 'A custom stat from another plugin.', illustration: 'microphone',
    }),
    stat('peer_feedback', 'pair', 'Feedback', {
      values: [{ label: 'given', value: 24 }, { label: 'received', value: 31 }],
    }, { illustration: 'chat' }),
    stat('peer_reviews', 'pair', 'Peer reviews', {
      values: [{ label: 'received', value: 12 }, { label: 'given', value: 9 }, { label: 'requested', value: 4 }],
    }, { illustration: 'clipboard', description: 'Reviews of your work, and of others\' work.' }),
    stat('badges_earned', 'number', 'Badges earned', { value: 14 }, { illustration: 'badge' }),
    stat('program_certificates', 'number', 'Program certificates', { value: 2 }, { illustration: 'certificate' }),
    stat('members_helped', 'number', 'Learners you helped', { value: 23 }, { illustration: 'people' }),
    stat('mentor_badge', 'ribbon', 'Mentor of the month', { value: 'Gold', label: 'Awarded in June' }),
    stat('course_team_roles', 'list', 'Course teams you joined', {
      value: 2, items: [{ id: 'c1', label: 'Data Literacy 101' }, { id: 'c2', label: 'Climate Science' }],
    }, { audience: 'author' }),
    stat('library_publishes', 'number', 'Library publishes', { value: 17 }, { audience: 'author' }),
  ].map((item, order) => ({ ...item, order: order * 10, summary: summary(item) }));

  const image = params.get('image');
  if (image) {
    stats = stats.map((item) => (item.id === 'courses_passed'
      ? { ...item, background_image: image === 'broken' ? '/does-not-exist.jpg' : SAMPLE_IMAGE_URL }
      : item));
  }
  const kind = params.get('fixture');
  if (kind === 'empty') { stats = []; }
  const pending = kind === 'pending' ? ['library_publishes'] : [];
  if (kind === 'pending') { stats = stats.filter((item) => item.id !== 'library_publishes'); }

  const theme = {};
  if (params.get('theme') === 'maroon') {
    Object.assign(theme, { primary: '#772432', accent: '#F2DF74', background: '#FBF7EE' });
  }
  if (params.get('animations')) { theme.animations = params.get('animations'); }

  return {
    available: true,
    year: YEAR,
    window: { start: `${YEAR}-12-01`, end: `${YEAR + 1}-01-31` },
    pending,
    theme,
    stats,
  };
}

/** Changes `initialize()` options for fixture mode: sample config and user, no login, sample review. */
export function applyFixture(options) {
  const params = new URLSearchParams(window.location.search);
  const { origin } = window.location;
  const configure = options.handlers?.config;
  Object.assign(options, {
    requireAuthenticatedUser: false,
    handlers: {
      ...options.handlers,
      config: () => {
        if (configure) { configure(); }
        mergeConfig({
          SITE_NAME: 'Open Campus',
          BASE_URL: origin,
          LMS_BASE_URL: origin,
          LOGIN_URL: `${origin}/login`,
          LOGOUT_URL: `${origin}/logout`,
          MARKETING_SITE_BASE_URL: origin,
          LOGO_URL: wordmark('#0A3055'),
          LOGO_WHITE_URL: wordmark('#FFFFFF'),
          LOGO_TRADEMARK_URL: wordmark('#0A3055'),
          FAVICON_URL: '',
        });
      },
      auth: async () => {
        setAuthenticatedUser(params.get('user') === 'anonymous'
          ? {
            userId: 3, username: '', name: '', administrator: false, roles: [],
          }
          : {
            userId: 3, username: 'alex', name: 'Alex Rivera', administrator: false, roles: [],
          });
      },
    },
  });
  overrideReviewSource(async () => fixtureReview(params));
  if (params.get('dir') === 'rtl') {
    // After i18n, which sets `dir` from the locale, and before the app renders.
    const { ready } = options.handlers;
    Object.assign(options.handlers, {
      ready: async () => {
        if (ready) { await ready(); }
        document.documentElement.setAttribute('dir', 'rtl');
      },
    });
  }
}
