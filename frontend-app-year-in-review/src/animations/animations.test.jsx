import React from 'react';
import PropTypes from 'prop-types';
import { render, screen } from '@testing-library/react';
import { mergeConfig } from '@edx/frontend-platform';

import {
  AnimationProvider, Confetti, CountUp, DEFAULT_ANIMATIONS, mergeAnimations, onMount, onView, resolveLevel,
  useAnimation, useAnimationLevel, withParent,
} from '.';

const Probe = ({ name }) => {
  const animation = useAnimation(name);
  return (
    <pre data-testid={`probe-${name}`}>
      {JSON.stringify({ enabled: animation.enabled, level: animation.level, variants: animation.variants })}
    </pre>
  );
};
Probe.propTypes = { name: PropTypes.string.isRequired };

const read = (name) => JSON.parse(screen.getByTestId(`probe-${name}`).textContent);

const Level = () => <span data-testid="level">{useAnimationLevel()}</span>;

describe('mergeAnimations', () => {
  it('merges label by label, removes null labels, turns off null entries, adds new names', () => {
    const merged = mergeAnimations(
      { card: { hidden: { opacity: 0 }, visible: { opacity: 1 }, hover: { y: -4 } }, bar: { hidden: {} } },
      { card: { hover: null, visible: { opacity: 1, y: 0 } }, bar: null, radar: { hidden: { scale: 0 } } },
      'ignored',
      { card: 'ignored too' },
    );
    expect(merged).toEqual({
      card: { hidden: { opacity: 0 }, visible: { opacity: 1, y: 0 } },
      bar: null,
      radar: { hidden: { scale: 0 } },
    });
  });

  it('leaves the defaults untouched', () => {
    const before = JSON.stringify(DEFAULT_ANIMATIONS.card);
    mergeAnimations(DEFAULT_ANIMATIONS, { card: { hover: null } });
    expect(JSON.stringify(DEFAULT_ANIMATIONS.card)).toBe(before);
  });
});

describe('resolveLevel', () => {
  it.each([
    [undefined, false, 'full'],
    ['full', false, 'full'],
    ['full', true, 'reduced'],
    ['reduced', false, 'reduced'],
    ['off', true, 'off'],
    ['off', false, 'off'],
  ])('theme %s with reduced-motion preference %s gives %s', (requested, prefers, expected) => {
    expect(resolveLevel(requested, prefers)).toBe(expected);
  });
});

describe('AnimationProvider', () => {
  afterEach(() => mergeConfig({ YEAR_IN_REVIEW_ANIMATIONS: {} }));

  it('serves the defaults at full motion', () => {
    render(<AnimationProvider><Probe name="card" /><Level /></AnimationProvider>);
    expect(read('card')).toEqual({ enabled: true, level: 'full', variants: JSON.parse(JSON.stringify(DEFAULT_ANIMATIONS.card)) });
    expect(screen.getByTestId('level')).toHaveTextContent('full');
  });

  it('merges YEAR_IN_REVIEW_ANIMATIONS from the MFE config over the defaults', () => {
    mergeConfig({
      YEAR_IN_REVIEW_ANIMATIONS: {
        card: { hidden: { opacity: 0, rotate: -3 } },
        bar: null,
      },
    });
    render(<AnimationProvider><Probe name="card" /><Probe name="bar" /></AnimationProvider>);
    expect(read('card').variants.hidden).toEqual({ opacity: 0, rotate: -3 });
    expect(read('card').variants.hover).toEqual(JSON.parse(JSON.stringify(DEFAULT_ANIMATIONS.card.hover)));
    expect(read('bar')).toEqual({ enabled: false, level: 'full' });
  });

  it('lets nested providers merge their variants (prop or plugin content) over the parent ones', () => {
    mergeConfig({ YEAR_IN_REVIEW_ANIMATIONS: { card: { hidden: { opacity: 0.5 } } } });
    render(
      <AnimationProvider level="reduced">
        <AnimationProvider variants={{ card: { visible: { opacity: 1 } } }} content={{ variants: { chip: null } }}>
          <Probe name="card" />
          <Probe name="chip" />
        </AnimationProvider>
      </AnimationProvider>,
    );
    expect(read('card')).toMatchObject({
      enabled: true, level: 'reduced', variants: { hidden: { opacity: 0.5 }, visible: { opacity: 1 } },
    });
    expect(read('chip').enabled).toBe(false);
  });

  it('turns everything off with level "off"', () => {
    render(<AnimationProvider level="off"><Probe name="card" /><Level /></AnimationProvider>);
    expect(read('card')).toEqual({ enabled: false, level: 'off' });
    expect(screen.getByTestId('level')).toHaveTextContent('off');
  });

  it('is off outside a provider', () => {
    render(<Probe name="card" />);
    expect(read('card').enabled).toBe(false);
  });
});

describe('motion props', () => {
  const enabled = { enabled: true, variants: { hidden: {}, visible: {} } };
  const disabled = { enabled: false };

  it('are empty when the animation is off', () => {
    expect(onMount(disabled)).toEqual({});
    expect(onView(disabled)).toEqual({});
    expect(withParent(disabled)).toEqual({});
  });

  it('play hidden -> visible on mount, in view or from the parent', () => {
    expect(onMount(enabled)).toEqual({ variants: enabled.variants, initial: 'hidden', animate: 'visible' });
    expect(onView(enabled, { amount: 0.5 })).toEqual({
      variants: enabled.variants, initial: 'hidden', whileInView: 'visible', viewport: { once: true, amount: 0.5 },
    });
    expect(withParent(enabled)).toEqual({ variants: enabled.variants });
  });
});

describe('CountUp', () => {
  const format = (n) => `#${n}`;

  it('draws counting digits over the final value, which stays readable', () => {
    const { container } = render(<AnimationProvider><CountUp value={42} format={format} /></AnimationProvider>);
    expect(container.querySelector('.yir-count__final')).toHaveTextContent('#42');
    const digits = container.querySelector('.yir-count__digits');
    expect(digits).toHaveAttribute('aria-hidden', 'true');
    expect(digits).toHaveTextContent('#0');
  });

  it.each(['reduced', 'off'])('shows only the final value with %s motion', (level) => {
    const { container } = render(
      <AnimationProvider level={level}><CountUp value={42} format={format} /></AnimationProvider>,
    );
    expect(container.querySelector('.yir-count__digits')).toBeNull();
    expect(screen.getByText('#42')).toBeInTheDocument();
  });

  it('does not count when the number animation is turned off', () => {
    const { container } = render(
      <AnimationProvider variants={{ number: null }}><CountUp value={7} /></AnimationProvider>,
    );
    expect(container.querySelector('.yir-count')).toBeNull();
    expect(screen.getByText('7')).toBeInTheDocument();
  });
});

describe('Confetti', () => {
  it('bursts with full motion only', () => {
    const { rerender } = render(<AnimationProvider><Confetti seed="x" /></AnimationProvider>);
    const confetti = screen.getByTestId('confetti');
    expect(confetti).toHaveAttribute('aria-hidden', 'true');
    expect(confetti.children).toHaveLength(DEFAULT_ANIMATIONS.confetti.particles);

    rerender(<AnimationProvider level="reduced"><Confetti seed="x" /></AnimationProvider>);
    expect(screen.queryByTestId('confetti')).toBeNull();
    rerender(<AnimationProvider level="off"><Confetti seed="x" /></AnimationProvider>);
    expect(screen.queryByTestId('confetti')).toBeNull();
  });

  it('uses the particle count from an override', () => {
    render(<AnimationProvider variants={{ confetti: { particles: 5 } }}><Confetti /></AnimationProvider>);
    expect(screen.getByTestId('confetti').children).toHaveLength(5);
  });
});
