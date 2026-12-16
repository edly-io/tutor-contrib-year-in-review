import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import { AnimationProvider } from '../animations';
import SlideFrame from './SlideFrame';

jest.mock('../illustrations', () => ({
  // eslint-disable-next-line react/prop-types
  Illustration: ({ name }) => <svg data-testid="illustration" data-name={name} />,
}));

const renderFrame = (background) => render(
  <AnimationProvider level="off">
    <SlideFrame kind="stat" tone="dark" background={background} hue={2}><p>content</p></SlideFrame>
  </AnimationProvider>,
);

describe('SlideFrame', () => {
  it('shows the picture behind a scrim, then falls back to the illustration if it fails', () => {
    const { container } = renderFrame({ image: 'https://cdn.example.com/a.jpg', illustration: 'id:active_days' });
    const slide = container.querySelector('.yir-slide');
    expect(slide).toHaveClass('yir-slide--stat', 'yir-slide--dark');
    expect(slide).toHaveAttribute('data-background', 'image');
    expect(container.querySelector('.yir-slide__scrim')).not.toBeNull();
    expect(container.querySelector('.yir-slide__backdrop')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.error(container.querySelector('img.yir-slide__image'));
    expect(slide).toHaveAttribute('data-background', 'illustration');
    expect(screen.getByTestId('illustration')).toHaveAttribute('data-name', 'id:active_days');
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  it('shows the illustration when there is no picture', () => {
    const { container } = renderFrame({ image: null, illustration: 'default' });
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.yir-slide')).toHaveAttribute('data-illustration', 'default');
  });
});
