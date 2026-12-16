import React from 'react';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { LazyMotion, domAnimation } from 'framer-motion';

import { AnimationProvider } from '../animations';
import { buildSlides } from '../data/slides';
import Story from './Story';

const stats = [{ id: 'a', type: 'number', title: 'A' }, { id: 'b', type: 'number', title: 'B' }];
const slides = buildSlides(stats);
const renderStory = () => render(
  <IntlProvider locale="en">
    <LazyMotion features={domAnimation}>
      <AnimationProvider>
        <Story
          slides={slides}
          slideTitle={(slide) => slide.stat?.title || slide.kind}
          renderSlide={(slide) => <p>{slide.stat?.title || slide.kind}</p>}
        />
      </AnimationProvider>
    </LazyMotion>
  </IntlProvider>,
);
const current = () => screen.getByRole('group', { name: /slide \d+ of \d+/ });

describe('the story with the system "reduce motion" setting', () => {
  beforeAll(() => {
    window.matchMedia = jest.fn((query) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }));
  });
  afterAll(() => { delete window.matchMedia; });
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('does not move by itself, but still moves on request, and plays once asked to', () => {
    renderStory();
    const story = screen.getByRole('region', { name: 'Your year in review' });
    expect(story).toHaveAttribute('data-playing', 'false');
    act(() => { jest.advanceTimersByTime(60000); });
    expect(current()).toHaveAccessibleName('intro, slide 1 of 4');
    fireEvent.keyDown(story, { key: 'ArrowRight' });
    expect(current()).toHaveAccessibleName('A, slide 2 of 4');
    fireEvent.click(screen.getByRole('button', { name: 'Play the story' }));
    expect(story).toHaveAttribute('data-playing', 'true');
  });
});
