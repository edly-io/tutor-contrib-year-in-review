/**
 * The music picker slot, in its own module so that the story does not load the site header and
 * footer (see `./index.jsx`, which lists it with the other slots).
 */
import React from 'react';
import PropTypes from 'prop-types';
import { PluginSlot } from '@openedx/frontend-plugin-framework';

export const MUSIC_PICKER_SLOT_ID = 'org.openedx.frontend.year_in_review.music_picker.v1';

/**
 * The music picker, over the story while it is open (the music-note button of the story toolbar
 * opens it). `tracks`: `{ id, title, url }`; `current`: the id of the track playing; `select(id)`
 * plays a track (crossfade), saves the pick and turns the sound on; `close(returnFocus)` closes the
 * picker (the story resumes).
 */
const MusicPickerSlot = ({
  tracks, current = undefined, select, close, children = null,
}) => {
  const pluginProps = {
    tracks, current, select, close,
  };
  return <PluginSlot id={MUSIC_PICKER_SLOT_ID} pluginProps={pluginProps}>{children}</PluginSlot>;
};

MusicPickerSlot.propTypes = {
  tracks: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, title: PropTypes.string })).isRequired,
  current: PropTypes.string,
  select: PropTypes.func.isRequired,
  close: PropTypes.func.isRequired,
  children: PropTypes.node,
};

export default MusicPickerSlot;
