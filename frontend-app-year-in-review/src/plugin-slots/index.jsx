/**
 * Plugin slots of the Year in Review MFE. Configure them with tutor-mfe's PLUGIN_SLOTS filter for
 * the MFE name "year-in-review" (see README, "Customizing the UI"). Each slot renders its default
 * content unless a plugin hides, wraps, modifies or replaces it.
 */
import React from 'react';
import PropTypes from 'prop-types';
import { PluginSlot } from '@openedx/frontend-plugin-framework';
import Header from '@edx/frontend-component-header';
import { FooterSlot as OpenedxFooterSlot } from '@edx/frontend-component-footer';

import { AnimationProvider, DEFAULT_ANIMATIONS } from '../animations';
import { MUSIC_PICKER_SLOT_ID } from './MusicPickerSlot';
import { SHARE_SLOT_ID } from './ShareSlot';

export { default as MusicPickerSlot } from './MusicPickerSlot';
export { default as ShareSlot } from './ShareSlot';

export const SLOT_IDS = {
  animations: 'org.openedx.frontend.year_in_review.animations.v1',
  header: 'org.openedx.frontend.year_in_review.header.v1',
  start: 'org.openedx.frontend.year_in_review.start.v1',
  musicPicker: MUSIC_PICKER_SLOT_ID,
  hero: 'org.openedx.frontend.year_in_review.hero.v1',
  statCard: 'org.openedx.frontend.year_in_review.stat_card.v1',
  summary: 'org.openedx.frontend.year_in_review.summary.v1',
  share: SHARE_SLOT_ID,
  footer: 'org.openedx.frontend.year_in_review.footer.v1',
};

/**
 * Wraps the whole page in the AnimationProvider. A plugin passes its own variants with a Modify
 * operation on `default_contents` (`content: { variants }`), or wraps it with
 * `pluginProps.AnimationProvider` (inner providers merge over outer ones).
 */
export const AnimationSlot = ({ level = undefined, children = null }) => (
  <PluginSlot
    id={SLOT_IDS.animations}
    pluginProps={{ AnimationProvider, defaultAnimations: DEFAULT_ANIMATIONS }}
    slotOptions={{ mergeProps: true }}
  >
    <AnimationProvider level={level}>{children}</AnimationProvider>
  </PluginSlot>
);

// Default contents ignore the plugin props the slot merges into them.
const SiteHeader = () => <Header />;
const SiteFooter = () => <OpenedxFooterSlot />;

/** The Open edX site header; not rendered (by default) when the page is embedded. */
export const HeaderSlot = ({ review = null, embedded = false }) => (
  <PluginSlot id={SLOT_IDS.header} pluginProps={{ review, embedded }}>
    {embedded ? null : <SiteHeader />}
  </PluginSlot>
);

/**
 * The start screen, shown over the stage when the browser blocks music autoplay. `start()` plays
 * the music and the story from its first slide: call it from a click or key handler (the user's
 * gesture is what lets the music play).
 */
export const StartSlot = ({ review, start, children = null }) => (
  <PluginSlot id={SLOT_IDS.start} pluginProps={{ review, start }}>{children}</PluginSlot>
);

/**
 * Content of the intro slide (over its background): logo, the year, greeting. `stats` are the
 * stats that get a slide; `headline` is the first one with a positive number, or null.
 */
export const HeroSlot = ({
  review, stats = [], headline = null, children = null,
}) => (
  <PluginSlot id={SLOT_IDS.hero} pluginProps={{ review, stats, headline }}>{children}</PluginSlot>
);

/**
 * Content of a stat's slide (over its background): kicker, title, description and the stat's
 * card (see `components/cards/registry.js`). `index` and `total` count the stat slides.
 */
export const StatCardSlot = ({
  stat, index = 0, total = 1, children = null,
}) => (
  <PluginSlot id={SLOT_IDS.statCard} pluginProps={{ stat, index, total }}>{children}</PluginSlot>
);

/**
 * Content of the summary slide: logo, the year and one line per stat `summary` (`summaries`:
 * `{ id, type, label, value, unit }`), and the replay button (`replay()` restarts the story).
 */
export const SummarySlot = ({
  review, stats = [], summaries = [], replay = undefined, children = null,
}) => {
  const pluginProps = {
    review, stats, summaries, replay,
  };
  return <PluginSlot id={SLOT_IDS.summary} pluginProps={pluginProps}>{children}</PluginSlot>;
};

/** The Open edX site footer; not rendered (by default) when the page is embedded. */
export const FooterSlot = ({ review = null, embedded = false }) => (
  <PluginSlot id={SLOT_IDS.footer} pluginProps={{ review, embedded }}>
    {embedded ? null : <SiteFooter />}
  </PluginSlot>
);

const reviewShape = PropTypes.shape({ year: PropTypes.number });
const statShape = PropTypes.shape({ id: PropTypes.string, type: PropTypes.string });

AnimationSlot.propTypes = { level: PropTypes.string, children: PropTypes.node };
HeaderSlot.propTypes = { review: reviewShape, embedded: PropTypes.bool };
StartSlot.propTypes = { review: reviewShape.isRequired, start: PropTypes.func.isRequired, children: PropTypes.node };
HeroSlot.propTypes = {
  review: reviewShape.isRequired, stats: PropTypes.arrayOf(statShape), headline: statShape, children: PropTypes.node,
};
StatCardSlot.propTypes = {
  stat: statShape.isRequired, index: PropTypes.number, total: PropTypes.number, children: PropTypes.node,
};
SummarySlot.propTypes = {
  review: reviewShape.isRequired,
  stats: PropTypes.arrayOf(statShape),
  summaries: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, label: PropTypes.string })),
  replay: PropTypes.func,
  children: PropTypes.node,
};
FooterSlot.propTypes = { review: reviewShape, embedded: PropTypes.bool };
