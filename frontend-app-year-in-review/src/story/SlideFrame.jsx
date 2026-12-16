import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';

import { onMount, useAnimation } from '../animations';
import { Illustration } from '../illustrations';

/**
 * A full slide: its background (a picture, else a built-in illustration, also used when the picture
 * fails to load), a scrim that keeps the text readable on any background, and the content on top.
 *
 * `tone` is the color of the background under the text: `dark` slides have light text, `light`
 * ones dark text. `hue` (0-2) varies the base gradient from one stat slide to the next.
 */
const SlideFrame = ({
  kind, tone = 'dark', background, hue = 0, children,
}) => {
  const art = useAnimation('slideArt');
  const [failedImage, setFailedImage] = useState(null);
  const image = background.image && background.image !== failedImage ? background.image : null;
  return (
    <div
      className={`yir-slide yir-slide--${kind} yir-slide--${tone}`}
      data-hue={hue}
      data-background={image ? 'image' : 'illustration'}
      data-illustration={image ? undefined : background.illustration}
    >
      <div className="yir-slide__backdrop" aria-hidden="true">
        <m.div className="yir-slide__art" {...onMount(art)}>
          {image
            ? (
              <img
                className="yir-slide__image"
                src={image}
                alt=""
                decoding="async"
                onError={() => setFailedImage(image)}
              />
            )
            : <Illustration name={background.illustration} />}
        </m.div>
        <div className="yir-slide__scrim" />
      </div>
      <div className="yir-slide__content">{children}</div>
    </div>
  );
};

SlideFrame.propTypes = {
  kind: PropTypes.oneOf(['intro', 'stat', 'summary']).isRequired,
  tone: PropTypes.oneOf(['dark', 'light']),
  background: PropTypes.shape({ image: PropTypes.string, illustration: PropTypes.string.isRequired }).isRequired,
  hue: PropTypes.number,
  children: PropTypes.node.isRequired,
};

export default SlideFrame;
