import React from 'react';
import { Route, Routes, useParams } from 'react-router-dom';
import { AuthenticatedPageRoute } from '@edx/frontend-platform/react';

import YearInReviewPage from './components/YearInReviewPage';

/** The public page of a shared review: no login needed. */
const SharedReviewRoute = () => {
  const { shareId } = useParams();
  return <YearInReviewPage shareId={shareId} />;
};

/**
 * Routes (under the MFE's base path, e.g. /year-in-review/):
 * - `shared/:shareId`: a review its owner shared, for anyone (signed in or not);
 * - anything else: the signed-in user's own review (anonymous visitors are sent to the login).
 */
const App = () => (
  <Routes>
    <Route path="/shared/:shareId" element={<SharedReviewRoute />} />
    <Route path="*" element={<AuthenticatedPageRoute><YearInReviewPage /></AuthenticatedPageRoute>} />
  </Routes>
);

export default App;
