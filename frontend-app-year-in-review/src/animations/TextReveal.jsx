import React from 'react';
import PropTypes from 'prop-types';
import { m } from 'framer-motion';

import { onMount, useAnimation, withParent } from './AnimationProvider';

/**
 * Text whose words rise into place one after the other when it mounts (`slideWords` staggers,
 * `slideWord` moves each word inside a clipping box). Assistive technology reads the whole text
 * once (a visually hidden copy); the animated words are `aria-hidden`. Without motion it is plain
 * text.
 */
const TextReveal = ({ text, as: Tag = 'span', className = undefined }) => {
  const words = useAnimation('slideWords');
  const word = useAnimation('slideWord');
  const value = String(text ?? '');
  if (!words.enabled || !word.enabled || !value.trim()) {
    return <Tag className={className}>{value}</Tag>;
  }
  const parts = value.trim().split(/\s+/);
  return (
    <Tag className={className}>
      <span className="sr-only">{value}</span>
      <m.span className="yir-words" aria-hidden="true" {...onMount(words)}>
        {parts.map((part, index) => (
          // Words of a fixed text: their index is a stable key.
          // eslint-disable-next-line react/no-array-index-key
          <React.Fragment key={index}>
            {index > 0 && ' '}
            <span className="yir-word">
              <m.span className="yir-word__inner" {...withParent(word)}>{part}</m.span>
            </span>
          </React.Fragment>
        ))}
      </m.span>
    </Tag>
  );
};

TextReveal.propTypes = {
  text: PropTypes.string.isRequired,
  /** Element to render (h1, h2, p, span...). */
  as: PropTypes.elementType,
  className: PropTypes.string,
};

export default TextReveal;
