import PropTypes from 'prop-types';

export const statPropType = PropTypes.shape({
  id: PropTypes.string.isRequired,
  type: PropTypes.string.isRequired,
  audience: PropTypes.string,
  title: PropTypes.string,
  description: PropTypes.string,
  // eslint-disable-next-line react/forbid-prop-types
  data: PropTypes.object.isRequired,
});

/** Props every card component receives: the stat, and whether it is its section's featured card. */
export const cardPropTypes = {
  stat: statPropType.isRequired,
  featured: PropTypes.bool,
};

export default statPropType;
