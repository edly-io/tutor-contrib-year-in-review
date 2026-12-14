import React from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';
import { Card, Icon } from '@openedx/paragon';

import { Confetti, useAnimation, withParent } from '../../animations';
import { getStatIcon } from './icons';

/** Milestone cards get a confetti burst: highlights, a section's featured card, `data.milestone`. */
export const isMilestone = (stat, featured) => Boolean(
  featured || stat.type === 'highlight' || stat.data?.milestone === true,
);

/**
 * Frame of every card: entrance driven by its section (staggered), a lift on hover, an icon, the
 * stat's title (h3, under the section's h2) and description.
 */
const CardFrame = ({
  stat, wide = false, featured = false, icon = null, children = null,
}) => {
  const card = useAnimation('card');
  const hover = card.enabled && card.variants.hover ? { hover: card.variants.hover } : null;
  const classes = ['yir-card', `yir-card--${stat.type}`];
  if (wide) { classes.push('yir-card--wide'); }
  if (featured) { classes.push('yir-card--featured'); }

  return (
    <m.div className={classes.join(' ')} data-stat-id={stat.id} {...withParent(card)}>
      {/* The hover lift is on an inner element, so the outer one keeps following its section. */}
      <m.div className="yir-card__lift" {...(hover ? { variants: hover, whileHover: 'hover' } : {})}>
        <Card className="yir-card__surface">
          <Card.Section className="yir-card__body">
            <div className="yir-card__head">
              <span className="yir-card__icon" aria-hidden="true">
                <Icon src={icon || getStatIcon(stat)} />
              </span>
              <h3 className="yir-card__title">{stat.title}</h3>
            </div>
            {stat.description && <p className="yir-card__description">{stat.description}</p>}
            <div className="yir-card__content">{children}</div>
          </Card.Section>
        </Card>
        {isMilestone(stat, featured) && <Confetti seed={stat.id} />}
      </m.div>
    </m.div>
  );
};

CardFrame.propTypes = {
  stat: PropTypes.shape({
    id: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    title: PropTypes.string,
    description: PropTypes.string,
    // eslint-disable-next-line react/forbid-prop-types
    data: PropTypes.object,
  }).isRequired,
  /** Spans the whole row (charts). */
  wide: PropTypes.bool,
  /** First card of a section: larger, brand colors, confetti. */
  featured: PropTypes.bool,
  /** A Paragon icon component; defaults to the icon of the stat id or type. */
  icon: PropTypes.elementType,
  children: PropTypes.node,
};

export default CardFrame;
