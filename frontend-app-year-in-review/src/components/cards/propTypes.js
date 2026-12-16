import PropTypes from 'prop-types';

export const statPropType = PropTypes.shape({
  id: PropTypes.string.isRequired,
  type: PropTypes.string.isRequired,
  audience: PropTypes.string,
  title: PropTypes.string,
  description: PropTypes.string,
  background_image: PropTypes.string,
  illustration: PropTypes.string,
  // eslint-disable-next-line react/forbid-prop-types
  summary: PropTypes.object,
  // eslint-disable-next-line react/forbid-prop-types
  data: PropTypes.object.isRequired,
});

/** Props every card component receives: the stat whose slide it fills. */
export const cardPropTypes = {
  stat: statPropType.isRequired,
};

export default statPropType;
