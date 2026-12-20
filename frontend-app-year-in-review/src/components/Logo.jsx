import React, { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { getConfig } from '@edx/frontend-platform';

import { logoCandidates, platformName } from '../data/logo';

/**
 * The platform logo for a background `tone` (see `data/logo.js`).
 *
 * A logo that fails to load is replaced by the next one; when none loads (or there is none), the
 * platform name is shown as text, never a broken image.
 *
 * `plate`: always show it on a light plate (its regular logo, made for light backgrounds), so it
 * stands out whatever is behind it, e.g. a dark `theme.logo_url` over dark art. When the platform
 * only has a white logo, the plate is dark instead.
 */
const Logo = ({
  theme = null, branding = null, tone = 'dark', plate = false, className = '',
}) => {
  const config = getConfig();
  const candidates = useMemo(
    () => logoCandidates({
      theme, config, branding, tone: plate ? 'light' : tone,
    }),
    [theme, config, branding, tone, plate],
  );
  const sources = candidates.map(({ src }) => src).join(' ');
  const [failed, setFailed] = useState(0);
  useEffect(() => { setFailed(0); }, [sources]);

  const name = platformName({ config, branding });
  const logo = candidates[failed];
  const classes = ['yir-logo', className];
  if (!logo) {
    if (!name) { return null; }
    classes.push('yir-logo--name');
    if (plate) { classes.push('yir-logo--plate-light'); }
    return <span className={classes.filter(Boolean).join(' ')}>{name}</span>;
  }
  const plateTone = plate ? (logo.plate || 'light') : logo.plate;
  if (plateTone) { classes.push(`yir-logo--plate-${plateTone}`); }
  return (
    <span className={classes.filter(Boolean).join(' ')}>
      <img
        key={logo.src}
        className="yir-logo__image"
        src={logo.src}
        alt={name}
        onError={() => setFailed((count) => count + 1)}
      />
    </span>
  );
};

const brandingShape = PropTypes.shape({ platform_name: PropTypes.string, logo_url: PropTypes.string });

Logo.propTypes = {
  theme: PropTypes.shape({ logo_url: PropTypes.string }),
  branding: brandingShape,
  tone: PropTypes.oneOf(['dark', 'light']),
  plate: PropTypes.bool,
  className: PropTypes.string,
};

export default Logo;
