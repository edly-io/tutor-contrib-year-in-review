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
  sectionOther: {
    id: 'yearInReview.section.other',
    defaultMessage: 'More from your year',
    description: 'Title of a section for an audience this page has no title for (added by a plugin)',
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
  heroKicker: {
    id: 'yearInReview.hero.kicker',
    defaultMessage: 'Year in review',
    description: 'Small label above the page title in the hero banner',
  },
  heroGreeting: {
    id: 'yearInReview.hero.greeting',
    defaultMessage: '{name}, here is how your year went.',
    description: 'Greeting under the page title; name is the user\'s full name or username',
  },
  heroGreetingAnonymous: {
    id: 'yearInReview.hero.greeting.anonymous',
    defaultMessage: 'Here is how your year went.',
    description: 'Greeting under the page title when the user\'s name is not known',
  },
  heroHeadlineLabel: {
    id: 'yearInReview.hero.headline.label',
    defaultMessage: 'Highlight of your year',
    description: 'Accessible label of the headline stat shown in the hero banner',
  },
  viewLabel: {
    id: 'yearInReview.view.label',
    defaultMessage: 'Display',
    description: 'Accessible label of the buttons that switch between the grid and story views',
  },
  viewGrid: {
    id: 'yearInReview.view.grid',
    defaultMessage: 'All at once',
    description: 'Button that shows every section on one page (grid view)',
  },
  viewStory: {
    id: 'yearInReview.view.story',
    defaultMessage: 'Story',
    description: 'Button that shows one section per screen (story view)',
  },
  storyRegion: {
    id: 'yearInReview.story.region',
    defaultMessage: 'Your year, one section at a time',
    description: 'Accessible label of the story view',
  },
  storyHint: {
    id: 'yearInReview.story.hint',
    defaultMessage: 'Use the arrow keys, the buttons or swipe to move between sections.',
    description: 'Instructions for the story view',
  },
  storyPrevious: {
    id: 'yearInReview.story.previous',
    defaultMessage: 'Previous section',
    description: 'Button that goes back one section in the story view',
  },
  storyNext: {
    id: 'yearInReview.story.next',
    defaultMessage: 'Next section',
    description: 'Button that goes forward one section in the story view',
  },
  storyPosition: {
    id: 'yearInReview.story.position',
    defaultMessage: '{title}, section {index} of {total}',
    description: 'Announced when the story view moves to another section',
  },
  storyGoTo: {
    id: 'yearInReview.story.goTo',
    defaultMessage: 'Go to section {index} of {total}: {title}',
    description: 'Accessible label of a progress dot of the story view',
  },
  storySlide: {
    id: 'yearInReview.story.slide',
    defaultMessage: 'Section',
    description: 'Screen reader role description of one screen of the story view',
  },
  chartPeriod: {
    id: 'yearInReview.chart.period',
    defaultMessage: 'Period',
    description: 'Column header of the data table behind a bar chart',
  },
  chartCount: {
    id: 'yearInReview.chart.count',
    defaultMessage: 'Count',
    description: 'Column header of the data table behind a bar chart',
  },
  chartPeak: {
    id: 'yearInReview.chart.peak',
    defaultMessage: 'Busiest: {label} ({count})',
    description: 'Shown under a bar chart: the highlighted period and its count',
  },
  heatmapSummary: {
    id: 'yearInReview.heatmap.summary',
    defaultMessage: '{count, plural, one {# active day} other {# active days}}',
    description: 'Number of days with activity, shown under the activity calendar',
  },
  heatmapBusiest: {
    id: 'yearInReview.heatmap.busiest',
    defaultMessage: 'Busiest day: {date} ({count})',
    description: 'Day with the most activity, shown under the activity calendar',
  },
  heatmapLess: {
    id: 'yearInReview.heatmap.less',
    defaultMessage: 'Less',
    description: 'Start of the color legend of the activity calendar',
  },
  heatmapMore: {
    id: 'yearInReview.heatmap.more',
    defaultMessage: 'More',
    description: 'End of the color legend of the activity calendar',
  },
});

export default messages;
