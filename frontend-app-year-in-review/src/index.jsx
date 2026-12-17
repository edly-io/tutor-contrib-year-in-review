import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  APP_INIT_ERROR, APP_READY, initialize, subscribe,
} from '@edx/frontend-platform';
import { AppProvider, ErrorPage } from '@edx/frontend-platform/react';
import { messages as headerMessages } from '@edx/frontend-component-header';
import { messages as footerMessages } from '@edx/frontend-component-footer';

import appMessages from './i18n';
import defaultToInstalledParagonTheme from './data/paragonTheme';
import App from './App';
import './index.scss';

const root = createRoot(document.getElementById('root'));

subscribe(APP_READY, () => {
  root.render(
    <StrictMode>
      <AppProvider>
        <App />
      </AppProvider>
    </StrictMode>,
  );
});

subscribe(APP_INIT_ERROR, (error) => {
  root.render(<ErrorPage message={error.message} />);
});

async function start() {
  const options = {
    messages: [appMessages, headerMessages, footerMessages],
    // The public route (a shared review) works without a login; the user's own review asks for
    // one through its AuthenticatedPageRoute (see App.jsx).
    requireAuthenticatedUser: false,
    handlers: { config: defaultToInstalledParagonTheme },
  };
  // Development only: `?fixture=1` renders the page with sample data, without an LMS or a login
  // (see src/dev/fixture.js). The condition is false in production builds, so webpack drops this
  // block and the fixture module is not part of the bundle.
  if (process.env.NODE_ENV !== 'production' && new URLSearchParams(window.location.search).has('fixture')) {
    const { applyFixture } = await import(/* webpackChunkName: "dev-fixture" */ './dev/fixture');
    applyFixture(options);
  }
  initialize(options);
}

start();
