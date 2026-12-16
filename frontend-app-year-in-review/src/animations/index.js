/**
 * All the motion of the Year in Review MFE. Components ask for an animation by name with
 * `useAnimation(name)` and spread `onMount` / `onView` / `withParent` on a framer-motion `m.*`
 * element; when motion is off they get no motion props and render as plain elements.
 */
export {
  ANIMATION_LEVELS,
  AnimationProvider,
  getConfiguredAnimations,
  onMount,
  onView,
  resolveLevel,
  useAnimation,
  useAnimationOptions,
  useAnimationLevel,
  withParent,
} from './AnimationProvider';
export { default as DEFAULT_ANIMATIONS } from './defaults';
export { default as mergeAnimations } from './merge';
export { default as CountUp } from './CountUp';
export { default as Confetti } from './Confetti';
export { default as ConfettiShower } from './ConfettiShower';
export { default as TextReveal } from './TextReveal';
