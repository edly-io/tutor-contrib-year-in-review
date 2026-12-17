import { createContext, useContext } from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../messages';

/**
 * Whose review the page shows: the signed-in user's (`isPublic` false), or one someone shared
 * (`isPublic` true, `ownerName` their first name, or null).
 */
export const ReviewContext = createContext({ isPublic: false, ownerName: null });

export const useReviewContext = () => useContext(ReviewContext);

/**
 * The page's titles for the review shown: "Your 2026 in review" on the user's own page,
 * "Alex's 2026 in review" (or "A 2026 in review") on a shared one.
 */
export function useReviewTitles() {
  const intl = useIntl();
  const { isPublic, ownerName } = useReviewContext();
  const pick = (own, named, anonymous, values = {}) => {
    if (!isPublic) { return intl.formatMessage(own, values); }
    return ownerName
      ? intl.formatMessage(named, { ...values, name: ownerName })
      : intl.formatMessage(anonymous, values);
  };
  return {
    isPublic,
    ownerName,
    page: (year) => pick(messages.pageTitle, messages.publicPageTitle, messages.publicPageTitleAnonymous, { year }),
    kicker: () => pick(messages.introKicker, messages.publicIntroKicker, messages.publicIntroKickerAnonymous),
    story: () => pick(messages.storyLabel, messages.publicIntroKicker, messages.publicIntroKickerAnonymous),
    summary: (year) => pick(
      messages.summaryTitle,
      messages.publicSummaryTitle,
      messages.publicSummaryTitleAnonymous,
      { year },
    ),
    start: (year) => pick(
      messages.startButton,
      messages.publicStartButton,
      messages.publicStartButtonAnonymous,
      { year },
    ),
  };
}
