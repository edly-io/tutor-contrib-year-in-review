import React from 'react';
import { render, screen } from '@testing-library/react';

import {
  AnimationProvider, Confetti, CountUp, useAnimationLevel,
} from '.';

const Level = () => <span data-testid="level">{useAnimationLevel()}</span>;

describe('with the system "reduce motion" setting', () => {
  beforeAll(() => {
    // Must be set before framer-motion first reads the preference (it caches it per module).
    window.matchMedia = jest.fn((query) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }));
  });

  afterAll(() => { delete window.matchMedia; });

  it('lowers full motion to reduced: no count-up, no confetti', () => {
    const { container } = render(
      <AnimationProvider>
        <Level />
        <CountUp value={12} />
        <Confetti />
      </AnimationProvider>,
    );
    expect(screen.getByTestId('level')).toHaveTextContent('reduced');
    expect(container.querySelector('.yir-count')).toBeNull();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.queryByTestId('confetti')).toBeNull();
  });

  it('still honours "off" from the theme', () => {
    render(<AnimationProvider level="off"><Level /></AnimationProvider>);
    expect(screen.getByTestId('level')).toHaveTextContent('off');
  });
});
