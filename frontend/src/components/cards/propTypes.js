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

export default statPropType;
