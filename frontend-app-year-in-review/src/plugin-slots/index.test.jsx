import React from 'react';
import PropTypes from 'prop-types';
import { render, screen } from '@testing-library/react';
import { mergeConfig } from '@edx/frontend-platform';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { PLUGIN_OPERATIONS } from '@openedx/frontend-plugin-framework';

import {
  AnimationSlot, FooterSlot, HeaderSlot, HeroSlot, MusicPickerSlot, SLOT_IDS, ShareSlot, StartSlot, StatCardSlot,
  SummarySlot,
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
          fn: (widget) => ({ ...widget, content: { variants: { chip: { hidden: { opacity: 0 } }, slideWord: null } } }),
        }],
      },
    });
    renderIntl(<AnimationSlot><Probe name="chip" /><Probe name="slideWord" /><Probe name="bar" /></AnimationSlot>);
    expect(read('chip').hidden).toEqual({ opacity: 0 });
    expect(read('chip').visible).toBeDefined(); // merged, not replaced
    expect(read('slideWord')).toBeNull();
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
            <pluginProps.AnimationProvider variants={{ slideItem: { hidden: { opacity: 0.2 } } }}>
              {component}
            </pluginProps.AnimationProvider>
          ),
        }],
      },
    });
    renderIntl(<AnimationSlot level="reduced"><Probe name="slideItem" /></AnimationSlot>);
    expect(read('slideItem').hidden).toEqual({ opacity: 0.2 });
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

describe('slide content slots', () => {
  afterEach(() => setSlots({}));

  const insert = (id, RenderWidget) => setSlots({
    [id]: {
      keepDefault: false,
      plugins: [{
        op: PLUGIN_OPERATIONS.Insert,
        widget: {
          id: 'custom', type: 'DIRECT_PLUGIN', priority: 10, RenderWidget,
        },
      }],
    },
  });
  const review = { year: 2026 };

  it('render their default content without plugins', () => {
    renderIntl(
      <>
        <HeroSlot review={review}><p>intro</p></HeroSlot>
        <StatCardSlot stat={{ id: 'a', type: 'number' }}><p>stat</p></StatCardSlot>
        <SummarySlot review={review}><p>summary</p></SummarySlot>
      </>,
    );
    expect(screen.getByText('intro')).toBeInTheDocument();
    expect(screen.getByText('stat')).toBeInTheDocument();
    expect(screen.getByText('summary')).toBeInTheDocument();
  });

  it('give a stat slide plugin the stat and its position', () => {
    // eslint-disable-next-line react/prop-types
    insert(SLOT_IDS.statCard, ({ stat, index, total }) => <p>{`${stat.id} ${index + 1}/${total}`}</p>);
    renderIntl(<StatCardSlot stat={{ id: 'speeches', type: 'number' }} index={2} total={5}><p>default</p></StatCardSlot>);
    expect(screen.getByText('speeches 3/5')).toBeInTheDocument();
    expect(screen.queryByText('default')).toBeNull();
  });

  it('give a summary plugin the review, the summaries and replay', () => {
    const replay = jest.fn();
    // eslint-disable-next-line react/prop-types
    insert(SLOT_IDS.summary, ({ review: r, summaries, replay: again }) => (
      <button type="button" onClick={again}>{`${r.year}: ${summaries.map((s) => s.label).join(', ')}`}</button>
    ));
    renderIntl(<SummarySlot review={review} summaries={[{ id: 'a', label: 'Speeches given', value: 9 }]} replay={replay} />);
    screen.getByRole('button', { name: '2026: Speeches given' }).click();
    expect(replay).toHaveBeenCalled();
  });

  it('render the start screen by default, or a plugin given the review and start', () => {
    const start = jest.fn();
    const Gate = () => <p>gate</p>; // the default content (StartGate) takes the slot's props
    const { unmount } = renderIntl(<StartSlot review={review} start={start}><Gate /></StartSlot>);
    expect(screen.getByText('gate')).toBeInTheDocument();
    unmount();
    // eslint-disable-next-line react/prop-types
    insert(SLOT_IDS.start, ({ review: r, start: go }) => <button type="button" onClick={go}>{`Start ${r.year}`}</button>);
    renderIntl(<StartSlot review={review} start={start}><Gate /></StartSlot>);
    expect(screen.queryByText('gate')).toBeNull();
    screen.getByRole('button', { name: 'Start 2026' }).click();
    expect(start).toHaveBeenCalled();
  });

  it('give a share plugin the review, the summaries, the share state and close', () => {
    const enable = jest.fn();
    const close = jest.fn();
    expect(SLOT_IDS.share).toBe('org.openedx.frontend.year_in_review.share.v1');
    // eslint-disable-next-line react/prop-types
    insert(SLOT_IDS.share, ({ review: r, summaries, share }) => (
      <button type="button" onClick={() => share.enable()}>
        {`${r.year} ${summaries.length} ${share.shareUrl}`}
      </button>
    ));
    renderIntl(
      <ShareSlot
        review={review}
        summaries={[{ id: 'a', label: 'A' }]}
        share={{
          available: true, enabled: true, shareUrl: 'https://x.test/s/', status: 'idle', enable,
        }}
        close={close}
      >
        <p>default content</p>
      </ShareSlot>,
    );
    expect(screen.queryByText('default content')).toBeNull();
    screen.getByRole('button', { name: '2026 1 https://x.test/s/' }).click();
    expect(enable).toHaveBeenCalled();
  });

  it('give a music picker plugin the tracks, the current one, select and close', () => {
    const select = jest.fn();
    const close = jest.fn();
    const tracks = [{ id: 'warm-pages', title: 'Warm Pages' }, { id: 'tea-break', title: 'Tea Break' }];
    expect(SLOT_IDS.musicPicker).toBe('org.openedx.frontend.year_in_review.music_picker.v1');
    const { unmount } = renderIntl(
      <MusicPickerSlot tracks={tracks} current="warm-pages" select={select} close={close}><p>picker</p></MusicPickerSlot>,
    );
    expect(screen.getByText('picker')).toBeInTheDocument();
    unmount();
    // eslint-disable-next-line react/prop-types
    insert(SLOT_IDS.musicPicker, ({ tracks: list, current, select: play }) => (
      <button type="button" onClick={() => play(list[1].id)}>{`${current} of ${list.length}`}</button>
    ));
    renderIntl(<MusicPickerSlot tracks={tracks} current="warm-pages" select={select} close={close}><p>picker</p></MusicPickerSlot>);
    expect(screen.queryByText('picker')).toBeNull();
    screen.getByRole('button', { name: 'warm-pages of 2' }).click();
    expect(select).toHaveBeenCalledWith('tea-break');
  });

  it('give an intro plugin the review, the stats and the headline', () => {
    // eslint-disable-next-line react/prop-types
    insert(SLOT_IDS.hero, ({ review: r, stats, headline }) => <p>{`${r.year} ${stats.length} ${headline.id}`}</p>);
    renderIntl(<HeroSlot review={review} stats={[{ id: 'a' }, { id: 'b' }]} headline={{ id: 'a' }} />);
    expect(screen.getByText('2026 2 a')).toBeInTheDocument();
  });
});
