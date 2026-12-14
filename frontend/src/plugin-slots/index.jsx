/**
 * Plugin slots of the Year in Review MFE. Configure them with tutor-mfe's PLUGIN_SLOTS filter for
 * the MFE name "year-in-review" (see README). Each slot renders its default content unless a plugin
 * hides or replaces it.
 */
import React from 'react';
import PropTypes from 'prop-types';
import { PluginSlot } from '@openedx/frontend-plugin-framework';

export const SLOT_IDS = {
  header: 'org.openedx.frontend.year_in_review.header.v1',
  section: 'org.openedx.frontend.year_in_review.section.v1',
  statCard: 'org.openedx.frontend.year_in_review.stat_card.v1',
  footer: 'org.openedx.frontend.year_in_review.footer.v1',
};

export const HeaderSlot = ({ review, children }) => (
  <PluginSlot id={SLOT_IDS.header} pluginProps={{ review }}>{children}</PluginSlot>
);

export const SectionSlot = ({ audience, stats, children }) => (
  <PluginSlot id={SLOT_IDS.section} pluginProps={{ audience, stats }}>{children}</PluginSlot>
);

export const StatCardSlot = ({ stat, children }) => (
  <PluginSlot id={SLOT_IDS.statCard} pluginProps={{ stat }}>{children}</PluginSlot>
);

export const FooterSlot = ({ review }) => (
  <PluginSlot id={SLOT_IDS.footer} pluginProps={{ review }} />
);

const reviewShape = PropTypes.shape({ year: PropTypes.number });
const statShape = PropTypes.shape({ id: PropTypes.string, type: PropTypes.string });

HeaderSlot.propTypes = { review: reviewShape.isRequired, children: PropTypes.node };
HeaderSlot.defaultProps = { children: null };
SectionSlot.propTypes = {
  audience: PropTypes.string.isRequired, stats: PropTypes.arrayOf(statShape).isRequired, children: PropTypes.node,
};
SectionSlot.defaultProps = { children: null };
StatCardSlot.propTypes = { stat: statShape.isRequired, children: PropTypes.node };
StatCardSlot.defaultProps = { children: null };
FooterSlot.propTypes = { review: reviewShape.isRequired };
