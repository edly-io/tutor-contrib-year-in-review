import React from 'react';
import PropTypes from 'prop-types';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Button, ButtonGroup } from '@openedx/paragon';
import { GridView, ViewCarousel } from '@openedx/paragon/icons';

import messages from '../messages';

export const VIEWS = ['grid', 'story'];

/** View from `?view=story`; grid by default. */
export function initialView(win = window) {
  try {
    const view = new URLSearchParams(win.location.search).get('view');
    return VIEWS.includes(view) ? view : 'grid';
  } catch (error) {
    return 'grid';
  }
}

/** Switch between the grid (every section) and the story (one section per screen). */
const ViewToggle = ({ view, onChange }) => {
  const intl = useIntl();
  const button = (value, label, icon) => (
    <Button
      size="sm"
      variant={view === value ? 'primary' : 'outline-primary'}
      aria-pressed={view === value}
      iconBefore={icon}
      onClick={() => onChange(value)}
    >
      {intl.formatMessage(label)}
    </Button>
  );
  return (
    <div className="yir-view-toggle">
      <ButtonGroup role="group" aria-label={intl.formatMessage(messages.viewLabel)}>
        {button('grid', messages.viewGrid, GridView)}
        {button('story', messages.viewStory, ViewCarousel)}
      </ButtonGroup>
    </div>
  );
};

ViewToggle.propTypes = {
  view: PropTypes.oneOf(VIEWS).isRequired,
  onChange: PropTypes.func.isRequired,
};

export default ViewToggle;
