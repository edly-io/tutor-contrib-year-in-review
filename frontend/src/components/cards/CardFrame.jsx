import React from 'react';
import PropTypes from 'prop-types';
import { Card } from '@openedx/paragon';

const CardFrame = ({
  stat, wide, children,
}) => (
  <Card className={`yir-card yir-card--${stat.type}${wide ? ' yir-card--wide' : ''}`} data-stat-id={stat.id}>
    <Card.Section>
      <h3 className="h5 mb-2">{stat.title}</h3>
      {stat.description && <p className="small text-muted">{stat.description}</p>}
      {children}
    </Card.Section>
  </Card>
);

CardFrame.propTypes = {
  stat: PropTypes.shape({
    id: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    title: PropTypes.string,
    description: PropTypes.string,
  }).isRequired,
  wide: PropTypes.bool,
  children: PropTypes.node,
};

CardFrame.defaultProps = { wide: false, children: null };

export default CardFrame;
