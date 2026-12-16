import React from 'react';
import PropTypes from 'prop-types';
import { render, screen } from '@testing-library/react';
import { mergeConfig } from '@edx/frontend-platform';

import {
  AnimationProvider, Confetti, ConfettiShower, CountUp, DEFAULT_ANIMATIONS, TextReveal, mergeAnimations, onMount,
  onView, resolveLevel,
  useAnimation, useAnimationLevel, useAnimationOptions, withParent,
} from '.';
import { MAX_PIECES, makeShower } from './ConfettiShower';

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
    const before = JSON.stringify(DEFAULT_ANIMATIONS.slideItem);
    mergeAnimations(DEFAULT_ANIMATIONS, { slideItem: { hidden: null } });
    expect(JSON.stringify(DEFAULT_ANIMATIONS.slideItem)).toBe(before);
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
    render(<AnimationProvider><Probe name="slideItem" /><Level /></AnimationProvider>);
    expect(read('slideItem')).toEqual({
      enabled: true, level: 'full', variants: JSON.parse(JSON.stringify(DEFAULT_ANIMATIONS.slideItem)),
    });
    expect(screen.getByTestId('level')).toHaveTextContent('full');
  });

  it('merges YEAR_IN_REVIEW_ANIMATIONS from the MFE config over the defaults', () => {
    mergeConfig({
      YEAR_IN_REVIEW_ANIMATIONS: {
        slideItem: { hidden: { opacity: 0, rotate: -3 } },
        bar: null,
      },
    });
    render(<AnimationProvider><Probe name="slideItem" /><Probe name="bar" /></AnimationProvider>);
    expect(read('slideItem').variants.hidden).toEqual({ opacity: 0, rotate: -3 });
    expect(read('slideItem').variants.visible).toEqual(JSON.parse(JSON.stringify(DEFAULT_ANIMATIONS.slideItem.visible)));
    expect(read('bar')).toEqual({ enabled: false, level: 'full' });
  });

  it('serves plain options whatever the level, and merges them key by key', () => {
    mergeConfig({ YEAR_IN_REVIEW_ANIMATIONS: { storyTimer: { intro: 3, 'id:active_days': 9 } } });
    const Options = () => <pre data-testid="options">{JSON.stringify(useAnimationOptions('storyTimer'))}</pre>;
    render(<AnimationProvider level="off"><Options /></AnimationProvider>);
    const options = JSON.parse(screen.getByTestId('options').textContent);
    expect(options).toMatchObject({ intro: 3, 'id:active_days': 9, number: DEFAULT_ANIMATIONS.storyTimer.number });
  });

  it('has the slide, transition and text variants', () => {
    ['slide', 'slideFade', 'slideArt', 'slideText', 'slideItem', 'slideWords', 'slideWord', 'slideValue',
      'summaryList', 'summaryItem'].forEach((name) => {
      expect(DEFAULT_ANIMATIONS[name]).toEqual(expect.any(Object));
    });
    expect(DEFAULT_ANIMATIONS.slide.enter(-1)).toMatchObject({ x: '-14%' });
    expect(DEFAULT_ANIMATIONS.slide.exit(1)).toMatchObject({ x: '-10%' });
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

describe('ConfettiShower', () => {
  it('rains pieces across the whole width with full motion only', () => {
    const { rerender } = render(<AnimationProvider><ConfettiShower /></AnimationProvider>);
    const shower = screen.getByTestId('confetti-shower');
    expect(shower).toHaveAttribute('aria-hidden', 'true');
    expect(shower.querySelectorAll('.yir-shower__piece')).toHaveLength(DEFAULT_ANIMATIONS.confettiShower.pieces);
    rerender(<AnimationProvider level="reduced"><ConfettiShower /></AnimationProvider>);
    expect(screen.queryByTestId('confetti-shower')).toBeNull();
    rerender(<AnimationProvider level="off"><ConfettiShower /></AnimationProvider>);
    expect(screen.queryByTestId('confetti-shower')).toBeNull();
  });

  it('is tuned or turned off through the animation entries, with a capped piece count', () => {
    const { rerender } = render(
      <AnimationProvider variants={{ confettiShower: { pieces: 5000 } }}><ConfettiShower /></AnimationProvider>,
    );
    expect(screen.getByTestId('confetti-shower').querySelectorAll('.yir-shower__piece')).toHaveLength(MAX_PIECES);
    rerender(<AnimationProvider variants={{ confettiShower: null }}><ConfettiShower /></AnimationProvider>);
    expect(screen.queryByTestId('confetti-shower')).toBeNull();
  });

  it('spreads deterministic pieces over the width and the start window', () => {
    const pieces = makeShower(40, { duration: 3, spread: 1.5, seed: 's' });
    expect(pieces).toHaveLength(40);
    expect(makeShower(40, { duration: 3, spread: 1.5, seed: 's' })).toEqual(pieces);
    const xs = pieces.map((p) => p.x);
    expect(Math.min(...xs)).toBeLessThan(10);
    expect(Math.max(...xs)).toBeGreaterThan(90);
    pieces.forEach((p) => {
      expect(p.delay).toBeGreaterThanOrEqual(0);
      expect(p.delay).toBeLessThanOrEqual(1.5);
      expect(p.duration).toBeGreaterThanOrEqual(2.1);
      expect(p.duration).toBeLessThanOrEqual(3.9);
    });
    expect(makeShower(-3)).toEqual([]);
    expect(makeShower('x')).toEqual([]);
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

describe('TextReveal', () => {
  it('reveals the words of a title, which assistive tech reads once', () => {
    const { container } = render(<AnimationProvider><TextReveal as="h2" text="Days you learned" /></AnimationProvider>);
    expect(screen.getByRole('heading', { level: 2, name: 'Days you learned' })).toBeInTheDocument();
    expect(container.querySelector('.yir-words')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('.yir-word')).toHaveLength(3);
  });

  it('is plain text without motion', () => {
    const { container } = render(<AnimationProvider level="off"><TextReveal as="h2" text="Days you learned" /></AnimationProvider>);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Days you learned');
    expect(container.querySelector('.yir-word')).toBeNull();
  });
});
