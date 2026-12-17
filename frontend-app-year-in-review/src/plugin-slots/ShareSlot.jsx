/**
 * The share slot, in its own module so that the story does not load the site header and footer
 * (see `./index.jsx`, which lists it with the other slots).
 */
import React from 'react';
import PropTypes from 'prop-types';
import { PluginSlot } from '@openedx/frontend-plugin-framework';

export const SHARE_SLOT_ID = 'org.openedx.frontend.year_in_review.share.v1';

/**
 * The content of the share dialog (the share button of the story toolbar opens it, on the user's
 * own review only). `share`: `{ available, enabled, shareUrl, status, enable() }` (`status`:
 * 'idle', 'loading' while the link is made, 'error'); `shareUrl` is the public page to post.
 * `close()` closes the dialog. The dialog itself (title, close button, focus) stays around it.
 */
const ShareSlot = ({
  review, summaries = [], share, close, children = null,
}) => {
  const pluginProps = {
    review, summaries, share, close,
  };
  return <PluginSlot id={SHARE_SLOT_ID} pluginProps={pluginProps}>{children}</PluginSlot>;
};

ShareSlot.propTypes = {
  review: PropTypes.shape({ year: PropTypes.number }).isRequired,
  summaries: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, label: PropTypes.string })),
  // eslint-disable-next-line react/forbid-prop-types
  share: PropTypes.object.isRequired,
  close: PropTypes.func.isRequired,
  children: PropTypes.node,
};

export default ShareSlot;
