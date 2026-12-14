import React from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../messages';
import { onView, useAnimation } from '../animations';
import { StatCardSlot } from '../plugin-slots';
import { getCardComponent } from './cards/registry';

export const SECTION_TITLES = {
  learner: messages.sectionLearner,
  author: messages.sectionAuthor,
};

// Card types that can be a section's featured card (charts are already full width).
const FEATURABLE = ['number', 'list', 'highlight'];

export const sectionTitle = (intl, audience) => intl.formatMessage(SECTION_TITLES[audience] || messages.sectionOther);

/**
 * One audience section: revealed when scrolled into view, its cards entering one after the other.
 * Its first number/list/highlight card is featured (larger, brand colors, confetti).
 */
const Section = ({ audience, stats }) => {
  const intl = useIntl();
  const section = useAnimation('section');
  const headingId = `yir-section-${String(audience).replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  return (
    <m.section
      className="yir-section"
      data-audience={audience}
      aria-labelledby={headingId}
      {...onView(section, { amount: 0.05 })}
    >
      <h2 id={headingId} className="yir-section__title">{sectionTitle(intl, audience)}</h2>
      <div className="yir-cards">
        {stats.map((stat, index) => {
          const Card = getCardComponent(stat);
          return (
            <StatCardSlot key={stat.id} stat={stat}>
              <Card stat={stat} featured={index === 0 && FEATURABLE.includes(stat.type)} />
            </StatCardSlot>
          );
        })}
      </div>
    </m.section>
  );
};

Section.propTypes = {
  audience: PropTypes.string.isRequired,
  stats: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, type: PropTypes.string })).isRequired,
};

export default Section;
