/**
 * Default motion of the Year in Review page: one entry per animated element.
 *
 * Each entry is a framer-motion `Variants` object (labels `hidden` and `visible`, plus `hover` for
 * cards and `enter` / `center` / `exit` for story steps). A few entries also carry plain options
 * (`duration`, `from`, `particles`, `spread`), read by the component that uses them.
 *
 * Only `opacity` and transforms (`x`, `y`, `scale`, `scaleY`, `rotate`) are animated, so nothing
 * moves the layout. Operators replace or merge these through `getConfig().YEAR_IN_REVIEW_ANIMATIONS`
 * or the `org.openedx.frontend.year_in_review.animations.v1` slot (see README, "Customizing the UI").
 */

const spring = { type: 'spring', stiffness: 260, damping: 24 };
const softSpring = { type: 'spring', stiffness: 180, damping: 22 };
const easeOut = [0.22, 1, 0.36, 1];

const DEFAULT_ANIMATIONS = {
  // Hero banner: fades in, then reveals its children one after the other.
  hero: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.5, ease: easeOut, staggerChildren: 0.18, delayChildren: 0.1,
      },
    },
  },
  // Lines of the hero (kicker, title, greeting, headline stat).
  heroItem: {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: softSpring },
  },
  // Hero background image: slow zoom out.
  heroImage: {
    hidden: { opacity: 0, scale: 1.12 },
    visible: { opacity: 1, scale: 1, transition: { duration: 1.6, ease: easeOut } },
  },
  // The year in the hero title counts up from `year + from`.
  heroYear: { from: -25, duration: 1.4 },
  // Headline stat of the hero: pops in after the title.
  heroHeadline: {
    hidden: { opacity: 0, scale: 0.85, y: 16 },
    visible: {
      opacity: 1, scale: 1, y: 0, transition: { ...spring, delay: 0.2 },
    },
  },
  // A section (audience) revealed when scrolled into view; its cards enter one after the other.
  section: {
    hidden: { opacity: 0, y: 40 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6, ease: easeOut, when: 'beforeChildren', staggerChildren: 0.09,
      },
    },
  },
  // Each card: staggered entrance (driven by its section) and a subtle lift on hover.
  card: {
    hidden: { opacity: 0, y: 28, scale: 0.96 },
    visible: {
      opacity: 1, y: 0, scale: 1, transition: spring,
    },
    hover: { y: -4, scale: 1.01, transition: { type: 'spring', stiffness: 400, damping: 28 } },
  },
  // Big numbers count up from 0 to their value.
  number: { duration: 1.6 },
  // Bar chart: bars grow from the baseline, one after the other.
  bars: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } },
  },
  bar: {
    hidden: { scaleY: 0, opacity: 0.4 },
    visible: { scaleY: 1, opacity: 1, transition: softSpring },
  },
  // Heatmap: cells fill in a diagonal wave; `custom` is the cell's wave index (column + row).
  heatmap: {
    hidden: {},
    visible: {},
  },
  heatmapCell: {
    hidden: { opacity: 0, scale: 0.3 },
    visible: (wave = 0) => ({
      opacity: 1,
      scale: 1,
      transition: { delay: 0.1 + wave * 0.014, duration: 0.35, ease: easeOut },
    }),
  },
  // List: chips pop in one after the other.
  list: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } },
  },
  chip: {
    hidden: { opacity: 0, scale: 0.6, y: 8 },
    visible: {
      opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 500, damping: 22 },
    },
  },
  // Confetti burst on milestone cards; `custom` is the particle ({ x, y, rotate, delay }).
  confetti: {
    particles: 18,
    spread: 120,
    hidden: {
      opacity: 0, x: 0, y: 0, scale: 0.4, rotate: 0,
    },
    visible: (particle = {}) => ({
      opacity: [0, 1, 1, 0],
      x: particle.x || 0,
      y: [0, (particle.y || 0) - 20, (particle.y || 0) + 40],
      scale: [0.4, 1, 1, 0.8],
      rotate: particle.rotate || 0,
      transition: {
        duration: 1.4, delay: 0.35 + (particle.delay || 0), ease: 'easeOut', times: [0, 0.2, 0.7, 1],
      },
    }),
  },
  // Pending notice and empty message.
  notice: {
    hidden: { opacity: 0, y: -8 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  },
  // Story mode: one section per screen; `custom` is the direction (1 forward, -1 back; already
  // flipped for right-to-left pages).
  story: {
    enter: (direction = 1) => ({ opacity: 0, x: direction * 80 }),
    center: { opacity: 1, x: 0, transition: softSpring },
    exit: (direction = 1) => ({ opacity: 0, x: direction * -80, transition: { duration: 0.2 } }),
  },
  // Active progress dot of story mode.
  storyDot: {
    hidden: { scale: 1, opacity: 0.5 },
    visible: { scale: 1.35, opacity: 1, transition: spring },
  },
};

export default DEFAULT_ANIMATIONS;
