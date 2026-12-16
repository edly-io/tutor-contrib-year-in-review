import React from 'react';
import PropTypes from 'prop-types';
import { getConfig } from '@edx/frontend-platform';

import pickLogo from '../data/logo';

/** The platform logo for a background `tone` (see `data/logo.js`); nothing when there is none. */
const Logo = ({ theme = null, tone = 'dark', className = '' }) => {
  const config = getConfig();
  const logo = pickLogo({ theme, config, tone });
  if (!logo) { return null; }
  const classes = ['yir-logo', className];
  if (logo.plate) { classes.push(`yir-logo--plate-${logo.plate}`); }
  return (
    <span className={classes.filter(Boolean).join(' ')}>
      <img className="yir-logo__image" src={logo.src} alt={config.SITE_NAME || ''} />
    </span>
  );
};

Logo.propTypes = {
  theme: PropTypes.shape({ logo_url: PropTypes.string }),
  tone: PropTypes.oneOf(['dark', 'light']),
  className: PropTypes.string,
};

export default Logo;
