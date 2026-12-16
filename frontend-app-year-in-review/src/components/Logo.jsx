import React from 'react';
import PropTypes from 'prop-types';
import { getConfig } from '@edx/frontend-platform';

import pickLogo from '../data/logo';

/**
 * The platform logo for a background `tone` (see `data/logo.js`); nothing when there is none.
 *
 * `plate`: always show it on a light plate (its regular logo, made for light backgrounds), so it
 * stands out whatever is behind it, e.g. a dark `theme.logo_url` over dark art. When the platform
 * only has a white logo, the plate is dark instead.
 */
const Logo = ({
  theme = null, tone = 'dark', plate = false, className = '',
}) => {
  const config = getConfig();
  const logo = pickLogo({ theme, config, tone: plate ? 'light' : tone });
  if (!logo) { return null; }
  const classes = ['yir-logo', className];
  const plateTone = plate ? (logo.plate || 'light') : logo.plate;
  if (plateTone) { classes.push(`yir-logo--plate-${plateTone}`); }
  return (
    <span className={classes.filter(Boolean).join(' ')}>
      <img className="yir-logo__image" src={logo.src} alt={config.SITE_NAME || ''} />
    </span>
  );
};

Logo.propTypes = {
  theme: PropTypes.shape({ logo_url: PropTypes.string }),
  tone: PropTypes.oneOf(['dark', 'light']),
  plate: PropTypes.bool,
  className: PropTypes.string,
};

export default Logo;
