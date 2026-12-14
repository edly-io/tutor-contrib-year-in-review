import { defineMessages } from '@edx/frontend-platform/i18n';

const messages = defineMessages({
  pageTitle: {
    id: 'yearInReview.page.title',
    defaultMessage: 'Your {year} in review',
    description: 'Heading of the Year in Review page',
  },
  loading: {
    id: 'yearInReview.page.loading',
    defaultMessage: 'Gathering your year...',
    description: 'Shown while the review loads',
  },
  error: {
    id: 'yearInReview.page.error',
    defaultMessage: 'We could not load your year in review. Please try again later.',
    description: 'Shown when the review fails to load',
  },
  unavailable: {
    id: 'yearInReview.page.unavailable',
    defaultMessage: 'Your year in review is not available right now. Come back in December!',
    description: 'Shown outside the review window or when the feature is off',
  },
  empty: {
    id: 'yearInReview.page.empty',
    defaultMessage: 'No activity to show for {year} yet.',
    description: 'Shown when the user has no stats for the year',
  },
  pending: {
    id: 'yearInReview.page.pending',
    defaultMessage: 'Some of your stats are still being prepared.',
    description: 'Shown while some stats are computed in the background',
  },
  sectionLearner: {
    id: 'yearInReview.section.learner',
    defaultMessage: 'Your learning',
    description: 'Title of the learner section',
  },
  sectionAuthor: {
    id: 'yearInReview.section.author',
    defaultMessage: 'Your authoring',
    description: 'Title of the course author section',
  },
  days: {
    id: 'yearInReview.unit.days',
    defaultMessage: '{count, plural, one {day} other {days}}',
    description: 'Unit after a number of days',
  },
  streakRange: {
    id: 'yearInReview.streak.range',
    defaultMessage: '{start} - {end}',
    description: 'Date range of a streak',
  },
  andMore: {
    id: 'yearInReview.list.more',
    defaultMessage: 'and {count} more',
    description: 'Shown under a list when more items exist than are listed',
  },
});

export default messages;
