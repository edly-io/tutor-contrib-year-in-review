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
  // ------------------------------------------------------------------ Public page (shared review)
  publicPageTitle: {
    id: 'yearInReview.public.page.title',
    defaultMessage: '{name}\'s {year} in review',
    description: 'Heading of a review someone shared, on its public page; name is the owner\'s first name',
  },
  publicPageTitleAnonymous: {
    id: 'yearInReview.public.page.title.anonymous',
    defaultMessage: 'A {year} in review',
    description: 'Heading of a review someone shared, on its public page, when the owner\'s name is not known',
  },
  publicIntroKicker: {
    id: 'yearInReview.public.intro.kicker',
    defaultMessage: '{name}\'s year in review',
    description: 'Small label above the big year on the first slide of a shared review; name is the owner\'s first name',
  },
  publicIntroKickerAnonymous: {
    id: 'yearInReview.public.intro.kicker.anonymous',
    defaultMessage: 'A year in review',
    description: 'Small label above the big year on the first slide of a shared review, when the owner\'s name is not known',
  },
  publicIntroGreeting: {
    id: 'yearInReview.public.intro.greeting',
    defaultMessage: 'Here is how {name}\'s year went.',
    description: 'Line under the year on the first slide of a shared review; name is the owner\'s first name',
  },
  publicIntroGreetingAnonymous: {
    id: 'yearInReview.public.intro.greeting.anonymous',
    defaultMessage: 'Here is how the year went.',
    description: 'Line under the year on the first slide of a shared review, when the owner\'s name is not known',
  },
  publicSummaryTitle: {
    id: 'yearInReview.public.summary.title',
    defaultMessage: '{name}\'s {year} at a glance',
    description: 'Title of the last slide of a shared review; name is the owner\'s first name',
  },
  publicSummaryTitleAnonymous: {
    id: 'yearInReview.public.summary.title.anonymous',
    defaultMessage: 'A {year} at a glance',
    description: 'Title of the last slide of a shared review, when the owner\'s name is not known',
  },
  publicStartButton: {
    id: 'yearInReview.public.start.button',
    defaultMessage: 'Play {name}\'s {year} in review with music',
    description: 'Big play button of the start screen of a shared review; name is the owner\'s first name',
  },
  publicStartButtonAnonymous: {
    id: 'yearInReview.public.start.button.anonymous',
    defaultMessage: 'Play this {year} in review with music',
    description: 'Big play button of the start screen of a shared review, when the owner\'s name is not known',
  },
  publicLoading: {
    id: 'yearInReview.public.loading',
    defaultMessage: 'Loading the year in review...',
    description: 'Shown while a shared review loads',
  },
  publicError: {
    id: 'yearInReview.public.error',
    defaultMessage: 'We could not load this year in review. Please try again later.',
    description: 'Shown when a shared review fails to load',
  },
  publicUnavailable: {
    id: 'yearInReview.public.unavailable',
    defaultMessage: 'This year in review is not shared, or is no longer available.',
    description: 'Shown on the public page of a review that is not shared (or no longer)',
  },
  publicCtaLead: {
    id: 'yearInReview.public.cta.lead',
    defaultMessage: 'Learned with us in {year} too?',
    description: 'Line before the link to the visitor\'s own review, on the last slide of a shared review',
  },
  publicCta: {
    id: 'yearInReview.public.cta',
    defaultMessage: 'See your own year in review',
    description: 'Link from a shared review to the visitor\'s own review (asks to sign in when needed)',
  },

  // ------------------------------------------------------------- Share dialog (owner's review)
  shareButton: {
    id: 'yearInReview.share.button',
    defaultMessage: 'Share your year in review',
    description: 'Button of the story toolbar (next to the sound button) that opens the share dialog',
  },
  shareDialogTitle: {
    id: 'yearInReview.share.dialog.title',
    defaultMessage: 'Share your {year} in review',
    description: 'Title of the share dialog',
  },
  shareDialogClose: {
    id: 'yearInReview.share.dialog.close',
    defaultMessage: 'Close',
    description: 'Accessible name of the button that closes the share dialog',
  },
  shareGenerating: {
    id: 'yearInReview.share.generating',
    defaultMessage: 'Generating share link',
    description: 'Shown in the share dialog while the public link of the review is being made',
  },
  shareHelp: {
    id: 'yearInReview.share.help',
    defaultMessage: 'Anyone with the link will see your totals and your first name.',
    description: 'In the share dialog, above the share buttons: what the link makes public',
  },
  shareError: {
    id: 'yearInReview.share.error',
    defaultMessage: 'The share link could not be generated. Please try again.',
    description: 'Shown in the share dialog when making the public link failed',
  },
  shareRetry: {
    id: 'yearInReview.share.retry',
    defaultMessage: 'Retry',
    description: 'Button that tries again to make the public link, after an error',
  },
  shareLinks: {
    id: 'yearInReview.share.links',
    defaultMessage: 'Share your year in review',
    description: 'Accessible name of the list of share buttons',
  },
  shareFacebook: {
    id: 'yearInReview.share.facebook',
    defaultMessage: 'Facebook',
    description: 'Button that shares the review on Facebook',
  },
  shareFacebookLabel: {
    id: 'yearInReview.share.facebook.label',
    defaultMessage: 'Share on Facebook (opens in a new tab)',
    description: 'Accessible name of the Facebook share button',
  },
  shareX: {
    id: 'yearInReview.share.x',
    defaultMessage: 'X',
    description: 'Button that shares the review on X (formerly Twitter)',
  },
  shareXLabel: {
    id: 'yearInReview.share.x.label',
    defaultMessage: 'Share on X (opens in a new tab)',
    description: 'Accessible name of the X share button',
  },
  shareCopy: {
    id: 'yearInReview.share.copy',
    defaultMessage: 'Copy link',
    description: 'Button that copies the public link of the review',
  },
  shareCopied: {
    id: 'yearInReview.share.copied',
    defaultMessage: 'Link copied',
    description: 'Announced after the link was copied',
  },
  shareCopyFailed: {
    id: 'yearInReview.share.copy.failed',
    defaultMessage: 'Copy this link: {url}',
    description: 'Shown when the browser did not let the page copy the link',
  },
  shareMore: {
    id: 'yearInReview.share.more',
    defaultMessage: 'More',
    description: 'Button that opens the device\'s share sheet (other apps)',
  },
  shareMoreLabel: {
    id: 'yearInReview.share.more.label',
    defaultMessage: 'Share with another app',
    description: 'Accessible name of the button that opens the device\'s share sheet',
  },
  shareTitle: {
    id: 'yearInReview.share.title',
    defaultMessage: 'My {year} in review',
    description: 'Title of the shared link (device share sheet)',
  },
  sharePostPrefix: {
    id: 'yearInReview.share.post.prefix',
    defaultMessage: 'My {year} in review:',
    description: 'Start of the post text on X and the share sheet, followed by the totals (e.g. "Courses passed: 4, ...")',
  },
  shareHashtag: {
    id: 'yearInReview.share.hashtag',
    defaultMessage: '#YearInReview',
    description: 'Hashtag at the end of the post text; leave empty for none',
  },
  musicPickerButton: {
    id: 'yearInReview.music.picker.button',
    defaultMessage: 'Choose the music',
    description: 'Button next to the sound button that opens the list of background music tracks',
  },
  musicPickerTitle: {
    id: 'yearInReview.music.picker.title',
    defaultMessage: 'Music',
    description: 'Heading of the list of background music tracks',
  },
  musicPickerList: {
    id: 'yearInReview.music.picker.list',
    defaultMessage: 'Background music',
    description: 'Accessible name of the list of background music tracks',
  },
  musicPickerClose: {
    id: 'yearInReview.music.picker.close',
    defaultMessage: 'Close',
    description: 'Button that closes the list of background music tracks',
  },
  musicNowPlaying: {
    id: 'yearInReview.music.nowPlaying',
    defaultMessage: 'Now playing: {title}',
    description: 'Name of the background music track being played, in the music list',
  },
  trackWarmPages: {
    id: 'yearInReview.music.track.warm-pages',
    defaultMessage: 'Warm Pages',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackSunnyDesk: {
    id: 'yearInReview.music.track.sunny-desk',
    defaultMessage: 'Sunny Desk',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackOpenNotebook: {
    id: 'yearInReview.music.track.open-notebook',
    defaultMessage: 'Open Notebook',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackGardenPath: {
    id: 'yearInReview.music.track.garden-path',
    defaultMessage: 'Garden Path',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackBrightMargins: {
    id: 'yearInReview.music.track.bright-margins',
    defaultMessage: 'Bright Margins',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackSmallWins: {
    id: 'yearInReview.music.track.small-wins',
    defaultMessage: 'Small Wins',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackTeaBreak: {
    id: 'yearInReview.music.track.tea-break',
    defaultMessage: 'Tea Break',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackNextChapter: {
    id: 'yearInReview.music.track.next-chapter',
    defaultMessage: 'Next Chapter',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackKindWords: {
    id: 'yearInReview.music.track.kind-words',
    defaultMessage: 'Kind Words',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackEasySteps: {
    id: 'yearInReview.music.track.easy-steps',
    defaultMessage: 'Easy Steps',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
  trackGoldenHour: {
    id: 'yearInReview.music.track.golden-hour',
    defaultMessage: 'Golden Hour',
    description: 'Title of a built-in background music track (original instrumental music)',
  },
});

export default messages;
