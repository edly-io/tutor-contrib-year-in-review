import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  APP_INIT_ERROR, APP_READY, initialize, subscribe,
} from '@edx/frontend-platform';
import { AppProvider, ErrorPage } from '@edx/frontend-platform/react';
import { messages as headerMessages } from '@edx/frontend-component-header';
import { messages as footerMessages } from '@edx/frontend-component-footer';

import appMessages from './i18n';
import YearInReviewPage from './components/YearInReviewPage';
import './index.scss';

const root = createRoot(document.getElementById('root'));

subscribe(APP_READY, () => {
  root.render(
    <StrictMode>
      <AppProvider>
        <YearInReviewPage />
      </AppProvider>
    </StrictMode>,
  );
});

subscribe(APP_INIT_ERROR, (error) => {
  root.render(<ErrorPage message={error.message} />);
});

initialize({
  messages: [appMessages, headerMessages, footerMessages],
  requireAuthenticatedUser: true,
});
