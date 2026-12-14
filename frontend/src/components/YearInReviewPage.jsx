import React from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Alert, Container, Spinner } from '@openedx/paragon';

import messages from '../messages';
import useYearInReview from '../data/useYearInReview';
import {
  FooterSlot, HeaderSlot, SectionSlot, StatCardSlot,
} from '../plugin-slots';
import { getCardComponent } from './cards/registry';

const SECTION_TITLES = {
  learner: messages.sectionLearner,
  author: messages.sectionAuthor,
};

/** Stats grouped by audience, in the order the audiences first appear (the API sorts stats). */
export function groupByAudience(stats) {
  const groups = new Map();
  stats.forEach((stat) => {
    const audience = stat.audience || 'learner';
    if (!groups.has(audience)) { groups.set(audience, []); }
    groups.get(audience).push(stat);
  });
  return [...groups.entries()];
}

const YearInReviewPage = () => {
  const intl = useIntl();
  const { status, review } = useYearInReview();

  let content;
  if (status === 'loading') {
    content = <Spinner animation="border" screenReaderText={intl.formatMessage(messages.loading)} />;
  } else if (status === 'error') {
    content = <Alert variant="danger">{intl.formatMessage(messages.error)}</Alert>;
  } else if (!review.available) {
    content = <Alert variant="info">{intl.formatMessage(messages.unavailable)}</Alert>;
  } else {
    content = (
      <>
        <HeaderSlot review={review}>
          <h1 className="mb-4">{intl.formatMessage(messages.pageTitle, { year: review.year })}</h1>
        </HeaderSlot>
        {review.pending?.length > 0 && <Alert variant="light">{intl.formatMessage(messages.pending)}</Alert>}
        {review.stats.length === 0 && !review.pending?.length && (
          <p>{intl.formatMessage(messages.empty, { year: review.year })}</p>
        )}
        {groupByAudience(review.stats).map(([audience, stats]) => (
          <SectionSlot key={audience} audience={audience} stats={stats}>
            <section className="mb-5" data-audience={audience}>
              {SECTION_TITLES[audience] && <h2 className="h3 mb-3">{intl.formatMessage(SECTION_TITLES[audience])}</h2>}
              <div className="yir-cards">
                {stats.map((stat) => {
                  const Card = getCardComponent(stat);
                  return (
                    <StatCardSlot key={stat.id} stat={stat}>
                      <Card stat={stat} />
                    </StatCardSlot>
                  );
                })}
              </div>
            </section>
          </SectionSlot>
        ))}
        <FooterSlot review={review} />
      </>
    );
  }

  return <Container size="lg" className="year-in-review py-5">{content}</Container>;
};

export default YearInReviewPage;
