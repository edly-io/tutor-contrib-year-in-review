const { createConfig } = require('@openedx/frontend-build');

module.exports = createConfig('jest', {
  setupFilesAfterEnv: ['<rootDir>/src/setupTest.js'],
  coveragePathIgnorePatterns: ['src/setupTest.js', 'src/i18n', 'src/music/__mocks__', 'src/music/tracks.js'],
  // `src/music/tracks.js` uses `import.meta` (webpack asset URLs), which Jest cannot parse.
  moduleNameMapper: {
    '(^\\.|/music)/tracks$': '<rootDir>/src/music/__mocks__/tracks.js',
  },
});
