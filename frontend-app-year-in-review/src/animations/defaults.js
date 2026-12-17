/**
 * Default motion of the Year in Review story: one entry per animated element.
 *
 * Each entry is a framer-motion `Variants` object: labels `hidden` -> `visible` for content that
 * plays when its slide appears, `enter` / `center` / `exit` for the slide transitions. Some entries
 * also carry plain options (`duration`, `delay`, `from`, `particles`...), read by the component
 * that uses them, and `storyTimer` holds only options (how long each slide stays).
 *
 * Only `opacity` and transforms (`x`, `y`, `scale`, `scaleY`) are animated, so nothing moves the
 * layout. With reduced motion, framer-motion drops the transforms (fades remain), the story
 * cross-fades (`slideFade`) and numbers do not count. Operators replace or merge these through
 * `getConfig().YEAR_IN_REVIEW_ANIMATIONS` or the `org.openedx.frontend.year_in_review.animations.v1`
 * slot (see README, "Customizing the UI").
 */

const spring = { type: 'spring', stiffness: 260, damping: 24 };
const softSpring = { type: 'spring', stiffness: 170, damping: 22 };
const easeOut = [0.22, 1, 0.36, 1];
const easeIn = [0.64, 0, 0.78, 0];

const DEFAULT_ANIMATIONS = {
  // ------------------------------------------------------------------------------ Story playback
  // Seconds each slide stays before the story moves on: `id:<stat id>`, then the stat type, then
  // `default`; 0 stays until the user moves on. `autoplay` (full motion), `autoplayReduced` and
  // `autoplayOff`: whether the story plays by itself at that motion level.
  storyTimer: {
    autoplay: true,
    autoplayReduced: false,
    autoplayOff: false,
    intro: 5,
    summary: 0,
    number: 6,
    highlight: 6,
    pair: 7,
    list: 7,
    bars: 8,
    heatmap: 8,
    default: 6,
  },

  // --------------------------------------------------------------------------- Slide transitions
  // Full motion: the next slide slides in from the side it comes from; `custom` is the visual
  // direction (1: from the inline end, -1: from the start; already flipped for right-to-left).
  slide: {
    enter: (direction = 1) => ({ opacity: 0, x: `${direction * 14}%`, scale: 0.97 }),
    center: {
      opacity: 1, x: '0%', scale: 1, transition: { duration: 0.55, ease: easeOut },
    },
    exit: (direction = 1) => ({
      opacity: 0, x: `${direction * -10}%`, scale: 0.94, transition: { duration: 0.4, ease: easeIn },
    }),
  },
  // Reduced motion: cross-fade only.
  slideFade: {
    enter: { opacity: 0 },
    center: { opacity: 1, transition: { duration: 0.35 } },
    exit: { opacity: 0, transition: { duration: 0.3 } },
  },
  // Background illustration or picture of a slide: settles with a slow zoom.
  slideArt: {
    hidden: { opacity: 0, scale: 1.08 },
    visible: { opacity: 1, scale: 1, transition: { duration: 1.2, ease: easeOut } },
  },

  // ---------------------------------------------------------------------------------- Slide text
  // The text block of a slide: reveals its lines one after the other.
  slideText: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.14, delayChildren: 0.15 } },
  },
  // One line (kicker, description, the stat's visual...).
  slideItem: {
    hidden: { opacity: 0, y: 18 },
    visible: { opacity: 1, y: 0, transition: softSpring },
  },
  // Titles: their words rise into place one after the other (`slideWord` for each word).
  slideWords: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.07 } },
  },
  slideWord: {
    hidden: { opacity: 0, y: '105%' },
    visible: { opacity: 1, y: '0%', transition: { duration: 0.55, ease: easeOut } },
  },
  // The big value of a stat: pops in, then counts up (`number`).
  slideValue: {
    hidden: { opacity: 0, scale: 0.6 },
    visible: { opacity: 1, scale: 1, transition: spring },
  },
  // Big numbers count up from 0 to their value (options `duration`, `delay`, seconds).
  number: { duration: 1.4, delay: 0.35 },
  // The year of the intro counts up from `year + from`.
  introYear: { from: -25, duration: 1.6, delay: 0.25 },

  // ------------------------------------------------------------------------------------- Summary
  summaryList: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.06, delayChildren: 0.35 } },
  },
  summaryItem: {
    hidden: { opacity: 0, y: 14, scale: 0.94 },
    visible: {
      opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 380, damping: 26 },
    },
  },

  // ------------------------------------------------------------------------------- Stat visuals
  // Bar chart: bars grow from the baseline, one after the other.
  bars: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.05, delayChildren: 0.45 } },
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
      transition: { delay: 0.4 + wave * 0.012, duration: 0.35, ease: easeOut },
    }),
  },
  // List: chips pop in one after the other.
  list: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.07, delayChildren: 0.5 } },
  },
  chip: {
    hidden: { opacity: 0, scale: 0.6, y: 8 },
    visible: {
      opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 500, damping: 22 },
    },
  },
  // Pair (two or three numbers side by side): the parts pop in one after the other, the divider
  // between them grows, and each part's bar fills from the start.
  pair: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.2, delayChildren: 0.35 } },
  },
  pairPart: {
    hidden: { opacity: 0, y: 16, scale: 0.92 },
    visible: {
      opacity: 1, y: 0, scale: 1, transition: spring,
    },
  },
  pairDivider: {
    hidden: { opacity: 0, scaleY: 0 },
    visible: { opacity: 1, scaleY: 1, transition: { duration: 0.6, ease: easeOut } },
  },
  pairBar: {
    hidden: { scaleX: 0 },
    visible: { scaleX: 1, transition: { duration: 0.9, delay: 0.5, ease: easeOut } },
  },
  // Confetti shower over the whole summary card when it opens (full motion only). Options:
  // `pieces` (capped at 150), `duration` (seconds a piece takes to fall, +-30%), `spread` (seconds
  // over which pieces start). Each piece is a lane as tall as the card that slides down
  // (`confettiShower`) carrying a piece that sways and spins (`confettiPiece`); `custom` is the
  // piece ({ duration, delay, sway, spin }). Set `confettiShower: null` to turn it off.
  confettiShower: {
    pieces: 72,
    duration: 4,
    spread: 2,
    hidden: { y: '-100%' },
    visible: (piece = {}) => ({
      y: ['-100%', '8%'],
      transition: { duration: piece.duration || 4, delay: piece.delay || 0, ease: [0.35, 0.05, 0.75, 0.95] },
    }),
  },
  confettiPiece: {
    hidden: { x: 0, rotate: 0 },
    visible: (piece = {}) => ({
      x: [0, piece.sway || 0, -(piece.sway || 0) * 0.6, (piece.sway || 0) * 0.3],
      rotate: [0, piece.spin || 0],
      transition: { duration: piece.duration || 4, delay: piece.delay || 0, ease: 'easeInOut' },
    }),
  },
  // Confetti burst on highlight slides; `custom` is the particle ({ x, y, rotate, delay }).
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
        duration: 1.4, delay: 0.6 + (particle.delay || 0), ease: 'easeOut', times: [0, 0.2, 0.7, 1],
      },
    }),
  },
  // ------------------------------------------------------------------------------- Start screen
  // Shown when the browser blocks music autoplay (see src/music/autoplay.js). The screen fades in
  // and reveals its lines (`slideItem`), then zooms away into the intro once the button is pressed
  // (`exit`, passed down to the button and its decorations).
  startGate: {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.35, staggerChildren: 0.12, delayChildren: 0.1 } },
    exit: {
      opacity: 0, scale: 1.08, transition: { duration: 0.5, delay: 0.15, ease: easeIn },
    },
  },
  // The play button: pops in, lifts on hover and focus, presses in, and "pops" when it is pressed.
  startButton: {
    hidden: { opacity: 0, scale: 0.5 },
    visible: {
      opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 15 },
    },
    hover: { scale: 1.06, y: -4, transition: spring },
    tap: { scale: 0.92, y: 0, transition: { duration: 0.1 } },
    exit: {
      opacity: 0,
      scale: 1.4,
      transition: { duration: 0.45, ease: easeOut, opacity: { duration: 0.45, ease: easeIn } },
    },
  },
  // Rings that pulse out of the button (full motion only); `custom` is the ring's index. Option
  // `rings` (how many, at most 4; 0 for none).
  startHalo: {
    rings: 3,
    hidden: { opacity: 0, scale: 1 },
    visible: (ring = 0) => ({
      opacity: [0.8, 0],
      scale: [1, 1.8],
      transition: {
        duration: 2.7, delay: 0.6 + ring * 0.9, repeat: Infinity, ease: 'easeOut',
      },
    }),
    exit: { opacity: 0, transition: { duration: 0.15 } },
  },
  // A band of light sweeping across the button now and then (full motion only).
  startShimmer: {
    hidden: { x: '-130%' },
    visible: {
      x: ['-130%', '130%'],
      transition: {
        duration: 1.3, delay: 1.2, repeat: Infinity, repeatDelay: 2.4, ease: 'easeInOut',
      },
    },
  },
  // Sparkles around the button: the ring of sparkles turns slowly (`startOrbit`) and each one
  // twinkles (`startSparkle`, `custom` is its index); still with reduced or no motion. Option
  // `sparkles` (how many, at most 8; 0 for none).
  startOrbit: {
    hidden: { rotate: 0 },
    visible: { rotate: 360, transition: { duration: 18, repeat: Infinity, ease: 'linear' } },
  },
  startSparkle: {
    sparkles: 5,
    hidden: { opacity: 0, scale: 0.4 },
    visible: (index = 0) => ({
      opacity: [0.35, 1, 0.35],
      scale: [0.7, 1.15, 0.7],
      transition: {
        duration: 2.2, delay: 0.4 + index * 0.37, repeat: Infinity, ease: 'easeInOut',
      },
    }),
    exit: { opacity: 0, scale: 0, transition: { duration: 0.25 } },
  },

  // ------------------------------------------------------------------------------ Share dialog
  // The share dialog over the story (share button of the toolbar): it rises in and fades (`exit`
  // when it closes), and its share buttons pop in one after the other once the link is there.
  // Only with full motion; reduced or off: no motion.
  shareModal: {
    hidden: { opacity: 0, y: 16, scale: 0.97 },
    visible: {
      opacity: 1, y: 0, scale: 1, transition: { duration: 0.24, ease: easeOut },
    },
    exit: {
      opacity: 0, y: 12, scale: 0.98, transition: { duration: 0.16, ease: easeIn },
    },
  },
  shareLink: {
    hidden: { opacity: 0, scale: 0.7, y: 6 },
    visible: {
      opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 480, damping: 24 },
    },
  },

  // ------------------------------------------------------------------------------ Music picker
  // The picker over the story (music-note button): it drops in and fades (`exit` when it closes),
  // and its tracks slide in one after the other. Only with full motion; reduced or off: no motion.
  musicPicker: {
    hidden: { opacity: 0, y: -8, scale: 0.97 },
    visible: {
      opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: easeOut, staggerChildren: 0.025 },
    },
    exit: {
      opacity: 0, y: -6, scale: 0.98, transition: { duration: 0.15, ease: easeIn },
    },
  },
  musicOption: {
    hidden: { opacity: 0, x: 6 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.2, ease: easeOut } },
  },

  // "Still being prepared" notice.
  notice: {
    hidden: { opacity: 0, y: -8 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  },
};

export default DEFAULT_ANIMATIONS;
