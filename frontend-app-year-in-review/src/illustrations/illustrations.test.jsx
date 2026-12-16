import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import {
  Illustration, illustrationKey, imageUrl, introBackground, registerIllustration, resolveBackground,
  summaryBackground,
} from '.';
import Classroom from './art/Classroom';

describe('slide backgrounds', () => {
  it('use the stat background_image first, then the illustration of its id, of its type, the default', () => {
    expect(resolveBackground({ id: 'active_days', type: 'number', background_image: 'https://cdn.example.com/a.jpg' }))
      .toEqual({ image: 'https://cdn.example.com/a.jpg', illustration: 'id:active_days' });
    expect(resolveBackground({ id: 'active_days', type: 'number', background_image: null }))
      .toEqual({ image: null, illustration: 'id:active_days' });
    expect(resolveBackground({ id: 'speeches_given', type: 'number' }))
      .toEqual({ image: null, illustration: 'type:number' });
    expect(resolveBackground({ id: 'mentor_badge', type: 'ribbon' }))
      .toEqual({ image: null, illustration: 'default' });
  });

  it('accept absolute and root-relative image URLs only', () => {
    expect(imageUrl(' /media/a.png ')).toBe('/media/a.png');
    expect(imageUrl('http://example.com/a.png')).toBe('http://example.com/a.png');
    ['//evil.example/a.png', ['java', 'script:alert(1)'].join(''), 'data:image/png;base64,AAA', 'a.png', '', null, 3]
      .forEach((value) => expect(imageUrl(value)).toBeNull());
  });

  it('use the theme hero image on the intro, and the built-in summary art', () => {
    expect(introBackground({ hero_image_url: '/hero.jpg' })).toEqual({ image: '/hero.jpg', illustration: 'intro' });
    expect(introBackground(undefined)).toEqual({ image: null, illustration: 'intro' });
    expect(summaryBackground()).toEqual({ image: null, illustration: 'summary' });
  });

  it('can be registered for a stat id or type, replacing the built-in ones', () => {
    const Podium = () => <svg data-testid="podium" />;
    registerIllustration({ type: 'ribbon', component: Podium });
    expect(illustrationKey({ id: 'mentor_badge', type: 'ribbon' })).toBe('type:ribbon');
    registerIllustration({ id: 'mentor_badge', load: () => Promise.resolve({ default: Podium }) });
    expect(illustrationKey({ id: 'mentor_badge', type: 'ribbon' })).toBe('id:mentor_badge');
    expect(() => registerIllustration({ id: 'x' })).toThrow();
    expect(() => registerIllustration({ component: Podium })).toThrow();
  });

  it('render a registered illustration', () => {
    const Podium = () => <svg data-testid="podium" />;
    registerIllustration({ slide: 'podium', component: Podium });
    render(<Illustration name="podium" />);
    expect(screen.getByTestId('podium')).toBeInTheDocument();
  });
});

describe('built-in illustrations', () => {
  it('are decorative SVG scenes that fill the slide and use theme colors through classes', () => {
    const { container } = render(<Classroom />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('preserveAspectRatio', 'xMidYMid slice');
    expect(container.querySelector('[fill^="#"]')).toBeNull();
    expect(container.querySelectorAll('.a, .b, .c').length).toBeGreaterThan(0);
  });

  it('load lazily, one chunk each', async () => {
    const { container } = render(<Illustration name="id:active_days" />);
    expect(container.querySelector('svg')).toBeNull();
    await waitFor(() => expect(container.querySelector('svg')).not.toBeNull());
  });
});
