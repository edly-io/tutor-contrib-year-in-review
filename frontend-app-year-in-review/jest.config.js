const { createConfig } = require('@openedx/frontend-build');

module.exports = createConfig('jest', {
  setupFilesAfterEnv: ['<rootDir>/src/setupTest.js'],
  coveragePathIgnorePatterns: ['src/setupTest.js', 'src/i18n'],
});
