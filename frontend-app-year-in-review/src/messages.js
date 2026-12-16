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
  introKicker: {
    id: 'yearInReview.intro.kicker',
    defaultMessage: 'Your year in review',
    description: 'Small label above the big year on the first slide',
  },
  introGreeting: {
    id: 'yearInReview.intro.greeting',
    defaultMessage: '{name}, here is how your year went.',
    description: 'Greeting under the year on the first slide; name is the user\'s full name or username',
  },
  introGreetingAnonymous: {
    id: 'yearInReview.intro.greeting.anonymous',
    defaultMessage: 'Here is how your year went.',
    description: 'Greeting under the year on the first slide when the user\'s name is not known',
  },
  introHint: {
    id: 'yearInReview.intro.hint',
    defaultMessage: 'Tap, swipe or use the arrow keys to move through your year.',
    description: 'How to move through the story, on the first slide',
  },
  audienceLearner: {
    id: 'yearInReview.audience.learner',
    defaultMessage: 'Your learning',
    description: 'Small label above the title of a learner stat slide',
  },
  audienceAuthor: {
    id: 'yearInReview.audience.author',
    defaultMessage: 'Your authoring',
    description: 'Small label above the title of a course author stat slide',
  },
  audienceOther: {
    id: 'yearInReview.audience.other',
    defaultMessage: 'Your year',
    description: 'Small label above the title of a stat slide whose audience this page has no label for (added by a plugin)',
  },
  statPosition: {
    id: 'yearInReview.stat.position',
    defaultMessage: '{index}/{total}',
    description: 'Position of a stat slide among the stat slides, e.g. 3/8',
  },
  summaryTitle: {
    id: 'yearInReview.summary.title',
    defaultMessage: 'Your {year} at a glance',
    description: 'Title of the last slide, which sums up every stat',
  },
  summaryThanks: {
    id: 'yearInReview.summary.thanks',
    defaultMessage: 'Thank you for learning with us in {year}.',
    description: 'Closing line of the last slide',
  },
  storyRegion: {
    id: 'yearInReview.story.region',
    defaultMessage: 'story',
    description: 'Screen reader role description of the story (a carousel of slides)',
  },
  storyLabel: {
    id: 'yearInReview.story.label',
    defaultMessage: 'Your year in review',
    description: 'Accessible name of the story',
  },
  storySlide: {
    id: 'yearInReview.story.slide',
    defaultMessage: 'slide',
    description: 'Screen reader role description of one slide of the story',
  },
  storyPosition: {
    id: 'yearInReview.story.position',
    defaultMessage: '{title}, slide {index} of {total}',
    description: 'Accessible name of a slide, also announced when the story moves to it',
  },
  storyPrevious: {
    id: 'yearInReview.story.previous',
    defaultMessage: 'Previous slide',
    description: 'Button (the back half of the story) that goes back one slide',
  },
  storyNext: {
    id: 'yearInReview.story.next',
    defaultMessage: 'Next slide',
    description: 'Button (the forward half of the story) that goes to the next slide',
  },
  storyPause: {
    id: 'yearInReview.story.pause',
    defaultMessage: 'Pause the story',
    description: 'Button that stops the slides from moving on by themselves',
  },
  storyPlay: {
    id: 'yearInReview.story.play',
    defaultMessage: 'Play the story',
    description: 'Button that makes the slides move on by themselves',
  },
  soundOff: {
    id: 'yearInReview.story.sound.off',
    defaultMessage: 'Turn sound off',
    description: 'Button that mutes the background music of the story',
  },
  soundOn: {
    id: 'yearInReview.story.sound.on',
    defaultMessage: 'Turn sound on',
    description: 'Button that plays the background music of the story',
  },
  startButton: {
    id: 'yearInReview.start.button',
    defaultMessage: 'Play your {year} year in review with music',
    description: 'Big play button of the start screen (shown when the browser blocks autoplay); starts the music and the story',
  },
  startHint: {
    id: 'yearInReview.start.hint',
    defaultMessage: 'Your highlights are ready. Press play to relive them.',
    description: 'Line under the title of the start screen, shown when the browser blocks autoplay. Leave empty to show no line.',
  },
  storyReplay: {
    id: 'yearInReview.story.replay',
    defaultMessage: 'Watch again',
    description: 'Button on the last slide that starts the story over',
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
