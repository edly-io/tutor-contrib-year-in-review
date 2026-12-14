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

export const SLOT_IDS = {
  animations: 'org.openedx.frontend.year_in_review.animations.v1',
  header: 'org.openedx.frontend.year_in_review.header.v1',
  hero: 'org.openedx.frontend.year_in_review.hero.v1',
  section: 'org.openedx.frontend.year_in_review.section.v1',
  statCard: 'org.openedx.frontend.year_in_review.stat_card.v1',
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

/** Hero banner: title with the year, greeting, headline stat. */
export const HeroSlot = ({ review, headline = null, children = null }) => (
  <PluginSlot id={SLOT_IDS.hero} pluginProps={{ review, headline }}>{children}</PluginSlot>
);

export const SectionSlot = ({ audience, stats, children = null }) => (
  <PluginSlot id={SLOT_IDS.section} pluginProps={{ audience, stats }}>{children}</PluginSlot>
);

export const StatCardSlot = ({ stat, children = null }) => (
  <PluginSlot id={SLOT_IDS.statCard} pluginProps={{ stat }}>{children}</PluginSlot>
);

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
HeroSlot.propTypes = { review: reviewShape.isRequired, headline: statShape, children: PropTypes.node };
SectionSlot.propTypes = {
  audience: PropTypes.string.isRequired, stats: PropTypes.arrayOf(statShape).isRequired, children: PropTypes.node,
};
StatCardSlot.propTypes = { stat: statShape.isRequired, children: PropTypes.node };
FooterSlot.propTypes = { review: reviewShape, embedded: PropTypes.bool };
