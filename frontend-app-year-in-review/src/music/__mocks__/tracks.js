// Jest stand-in for `../tracks.js` (which uses `import.meta`): the same ids and titles.
const BUILT_IN_TRACKS = [
  ['warm-pages', 'Warm Pages'],
  ['sunny-desk', 'Sunny Desk'],
  ['open-notebook', 'Open Notebook'],
  ['garden-path', 'Garden Path'],
  ['bright-margins', 'Bright Margins'],
  ['small-wins', 'Small Wins'],
  ['tea-break', 'Tea Break'],
  ['next-chapter', 'Next Chapter'],
  ['kind-words', 'Kind Words'],
  ['easy-steps', 'Easy Steps'],
  ['golden-hour', 'Golden Hour'],
].map(([id, title]) => ({ id, title, url: `/built-in/${id}.m4a` }));

export default BUILT_IN_TRACKS;
