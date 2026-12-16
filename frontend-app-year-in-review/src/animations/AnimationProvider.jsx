import React, { createContext, useContext, useMemo } from 'react';
import PropTypes from 'prop-types';
import {
  LazyMotion, MotionConfig, domAnimation, useReducedMotion,
} from 'framer-motion';
import { getConfig } from '@edx/frontend-platform';

import DEFAULT_ANIMATIONS from './defaults';
import mergeAnimations from './merge';

export const ANIMATION_LEVELS = ['full', 'reduced', 'off'];

const AnimationContext = createContext(null);

/**
 * The motion level actually used: `off` (nothing moves), `reduced` (fades only: no movement,
 * count-up or confetti) or `full`. The theme's `animations` setting can only lower it, and the
 * user's "reduce motion" system preference turns `full` into `reduced`.
 */
export function resolveLevel(requested, prefersReducedMotion) {
  if (requested === 'off') { return 'off'; }
  if (requested === 'reduced' || prefersReducedMotion) { return 'reduced'; }
  return 'full';
}

/** Defaults merged with `YEAR_IN_REVIEW_ANIMATIONS` from the MFE config (env.config.jsx). */
export function getConfiguredAnimations() {
  return mergeAnimations(DEFAULT_ANIMATIONS, getConfig()?.YEAR_IN_REVIEW_ANIMATIONS);
}

/**
 * Serves the animation variants to `useAnimation(name)`. Providers nest: an inner provider starts
 * from its parent's variants (the outermost one from the defaults and the MFE config) and merges
 * its own `variants` (or `content.variants`, as given by a plugin's Modify operation) over them.
 */
export const AnimationProvider = ({
  level = undefined, variants = undefined, content = undefined, children = null,
}) => {
  const parent = useContext(AnimationContext);
  const prefersReducedMotion = useReducedMotion();
  const requested = ANIMATION_LEVELS.includes(level) ? level : (parent?.requested || 'full');
  const contentVariants = content && typeof content === 'object' ? content.variants : undefined;

  const value = useMemo(() => ({
    requested,
    level: resolveLevel(requested, prefersReducedMotion),
    variants: mergeAnimations(parent ? parent.variants : getConfiguredAnimations(), variants, contentVariants),
  }), [requested, prefersReducedMotion, parent, variants, contentVariants]);

  const tree = (
    <AnimationContext.Provider value={value}>
      {/* "user" follows the system setting; "always" keeps fades and drops movement. */}
      <MotionConfig reducedMotion={value.level === 'full' ? 'user' : 'always'}>
        {children}
      </MotionConfig>
    </AnimationContext.Provider>
  );
  // Only the outermost provider loads the (small) DOM animation feature set.
  return parent ? tree : <LazyMotion features={domAnimation}>{tree}</LazyMotion>;
};

AnimationProvider.propTypes = {
  /** `full`, `reduced` or `off` (from the theme); inherited from the parent provider when unset. */
  level: PropTypes.string,
  /** Variants merged over the inherited ones (see `mergeAnimations`). */
  // eslint-disable-next-line react/forbid-prop-types
  variants: PropTypes.object,
  /** `{ variants }`, as set by a Modify operation on the animations plugin slot. */
  // eslint-disable-next-line react/forbid-prop-types
  content: PropTypes.any,
  children: PropTypes.node,
};

const OFF = { requested: 'off', level: 'off', variants: {} };

/**
 * The animation `name` (an entry of the defaults, or one added by an override):
 * `{ name, level, enabled, variants, options }`. `enabled` is false when the level is `off`, when the
 * entry was turned off (`null`) or outside a provider; then `variants` is undefined and the
 * component renders without motion. `options` is the raw entry, for plain values such as `duration`.
 */
export function useAnimation(name) {
  const context = useContext(AnimationContext) || OFF;
  const entry = context.variants[name];
  const enabled = context.level !== 'off' && Boolean(entry) && typeof entry === 'object';
  return {
    name,
    level: context.level,
    enabled,
    variants: enabled ? entry : undefined,
    options: enabled ? entry : {},
  };
}

/**
 * The raw entry `name` (e.g. `storyTimer`), whatever the motion level: for plain options that are
 * not motion. An empty object when the entry is missing or turned off (`null`).
 */
export function useAnimationOptions(name) {
  const entry = (useContext(AnimationContext) || OFF).variants[name];
  return entry && typeof entry === 'object' ? entry : {};
}

/** The motion level in use: `full`, `reduced` or `off` (`off` outside a provider). */
export function useAnimationLevel() {
  return (useContext(AnimationContext) || OFF).level;
}

/** Motion props that play `hidden` -> `visible` when the element mounts. */
export const onMount = (animation) => (animation.enabled
  ? { variants: animation.variants, initial: 'hidden', animate: 'visible' }
  : {});

/** Motion props that play `hidden` -> `visible` once, when the element scrolls into view. */
export const onView = (animation, viewport = {}) => (animation.enabled
  ? {
    variants: animation.variants,
    initial: 'hidden',
    whileInView: 'visible',
    viewport: { once: true, amount: 0.15, ...viewport },
  }
  : {});

/** Motion props for an element driven by its animated parent (staggered children). */
export const withParent = (animation) => (animation.enabled ? { variants: animation.variants } : {});
