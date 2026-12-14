import React from 'react';
import PropTypes from 'prop-types';
import { render, screen } from '@testing-library/react';
import { mergeConfig } from '@edx/frontend-platform';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { PLUGIN_OPERATIONS } from '@openedx/frontend-plugin-framework';

import {
  AnimationSlot, FooterSlot, HeaderSlot, SLOT_IDS,
} from '.';
import { useAnimation } from '../animations';

jest.mock('@edx/frontend-component-header', () => function SiteHeader() { return <div data-testid="site-header" />; });
jest.mock('@edx/frontend-component-footer', () => ({
  FooterSlot: function SiteFooter() { return <div data-testid="site-footer" />; },
}));

const Probe = ({ name }) => {
  const animation = useAnimation(name);
  return <pre data-testid={`probe-${name}`}>{JSON.stringify(animation.variants || null)}</pre>;
};
Probe.propTypes = { name: PropTypes.string.isRequired };
const read = (name) => JSON.parse(screen.getByTestId(`probe-${name}`).textContent);

const setSlots = (pluginSlots) => mergeConfig({ pluginSlots });
const renderIntl = (ui) => render(<IntlProvider locale="en">{ui}</IntlProvider>);

describe('animations slot', () => {
  afterEach(() => setSlots({}));

  it('serves the default variants without plugins', () => {
    renderIntl(<AnimationSlot><Probe name="chip" /></AnimationSlot>);
    expect(read('chip').hidden).toEqual({ opacity: 0, scale: 0.6, y: 8 });
  });

  it('takes variants from a Modify operation on the default contents', () => {
    setSlots({
      [SLOT_IDS.animations]: {
        keepDefault: true,
        plugins: [{
          op: PLUGIN_OPERATIONS.Modify,
          widgetId: 'default_contents',
          fn: (widget) => ({ ...widget, content: { variants: { chip: { hidden: { opacity: 0 } }, card: null } } }),
        }],
      },
    });
    renderIntl(<AnimationSlot><Probe name="chip" /><Probe name="card" /><Probe name="bar" /></AnimationSlot>);
    expect(read('chip').hidden).toEqual({ opacity: 0 });
    expect(read('chip').visible).toBeDefined(); // merged, not replaced
    expect(read('card')).toBeNull();
    expect(read('bar')).not.toBeNull();
  });

  it('lets a Wrap operation provide variants with the AnimationProvider it gets as a plugin prop', () => {
    setSlots({
      [SLOT_IDS.animations]: {
        keepDefault: true,
        plugins: [{
          op: PLUGIN_OPERATIONS.Wrap,
          widgetId: 'default_contents',
          // eslint-disable-next-line react/prop-types
          wrapper: ({ component, pluginProps }) => (
            <pluginProps.AnimationProvider variants={{ section: { hidden: { opacity: 0.2 } } }}>
              {component}
            </pluginProps.AnimationProvider>
          ),
        }],
      },
    });
    renderIntl(<AnimationSlot level="reduced"><Probe name="section" /></AnimationSlot>);
    expect(read('section').hidden).toEqual({ opacity: 0.2 });
  });
});

describe('header and footer slots', () => {
  afterEach(() => setSlots({}));

  it('render the Open edX header and footer on a full page', () => {
    renderIntl(<><HeaderSlot /><FooterSlot /></>);
    expect(screen.getByTestId('site-header')).toBeInTheDocument();
    expect(screen.getByTestId('site-footer')).toBeInTheDocument();
  });

  it('render no header or footer when embedded', () => {
    renderIntl(<><HeaderSlot embedded /><FooterSlot embedded /></>);
    expect(screen.queryByTestId('site-header')).toBeNull();
    expect(screen.queryByTestId('site-footer')).toBeNull();
  });

  it('can be replaced by a plugin, which is told whether the page is embedded', () => {
    setSlots({
      [SLOT_IDS.header]: {
        keepDefault: false,
        plugins: [{
          op: PLUGIN_OPERATIONS.Insert,
          widget: {
            id: 'custom-header',
            type: 'DIRECT_PLUGIN',
            priority: 10,
            // eslint-disable-next-line react/prop-types
            RenderWidget: ({ embedded }) => <div>{embedded ? 'framed' : 'custom header'}</div>,
          },
        }],
      },
    });
    renderIntl(<HeaderSlot />);
    expect(screen.getByText('custom header')).toBeInTheDocument();
    expect(screen.queryByTestId('site-header')).toBeNull();
  });
});
