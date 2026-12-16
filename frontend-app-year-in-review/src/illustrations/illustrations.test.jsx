import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import {
  Illustration, NAMES, illustrationKey, imageUrl, introBackground, registerIllustration, resolveBackground,
  summaryBackground,
} from '.';
import Badge from './art/Badge';
import Certificate from './art/Certificate';
import Chat from './art/Chat';
import Classroom from './art/Classroom';
import Clipboard from './art/Clipboard';
import Microphone from './art/Microphone';
import People from './art/People';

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

  it('use the illustration the stat names after its picture and before the art of its id and type', () => {
    expect(resolveBackground({
      id: 'active_days', type: 'number', illustration: 'microphone', background_image: '/a.jpg',
    })).toEqual({ image: '/a.jpg', illustration: 'name:microphone' });
    expect(resolveBackground({ id: 'active_days', type: 'number', illustration: 'chat' }))
      .toEqual({ image: null, illustration: 'name:chat' });
    expect(illustrationKey({ id: 'feedback', type: 'pair', illustration: ' clipboard ' })).toBe('name:clipboard');
    // Unknown or blank names are skipped.
    expect(illustrationKey({ id: 'active_days', type: 'number', illustration: 'nope' })).toBe('id:active_days');
    expect(illustrationKey({ id: 'x', type: 'pair', illustration: '' })).toBe('type:pair');
    expect(illustrationKey({ id: 'x', type: 'radar', illustration: null })).toBe('default');
  });

  it('ship the illustration names of the stat contract', () => {
    expect(NAMES).toEqual(expect.arrayContaining(['microphone', 'chat', 'badge', 'certificate', 'clipboard', 'people']));
  });

  it('can be registered by name', () => {
    const Podium = () => <svg data-testid="podium" />;
    registerIllustration({ name: 'podium', component: Podium });
    expect(illustrationKey({ id: 'x', type: 'number', illustration: 'podium' })).toBe('name:podium');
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
  it.each([
    ['Classroom', Classroom], ['Microphone', Microphone], ['Chat', Chat], ['Badge', Badge],
    ['Certificate', Certificate], ['Clipboard', Clipboard], ['People', People],
  ])('%s is a decorative SVG scene that fills the slide and uses theme colors through classes', (_, Art) => {
    const { container } = render(<Art />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('preserveAspectRatio', 'xMidYMid slice');
    expect(container.querySelector('[fill^="#"], [stop-color], [fill^="rgb"]')).toBeNull();
    expect(container.querySelectorAll('.a, .a2, .a3, .b, .b2, .c, .y').length).toBeGreaterThan(5);
  });

  it('draws the intro classroom in depth layers with a glow and floating motes (moved by CSS)', () => {
    const { container } = render(<Classroom />);
    expect(container.querySelector('svg')).toHaveClass('yir-art', 'yir-art--scene');
    ['far', 'mid', 'near'].forEach((layer) => {
      expect(container.querySelector(`.yir-art__layer--${layer}`)).not.toBeNull();
    });
    expect(container.querySelectorAll('.yir-art__glow').length).toBeGreaterThan(0);
    const motes = container.querySelectorAll('.yir-art__mote');
    expect(motes.length).toBeGreaterThan(8);
    expect(motes[0].style.getPropertyValue('--yir-mote-duration')).toMatch(/s$/);
  });

  it('load lazily, one chunk each', async () => {
    const { container } = render(<Illustration name="id:active_days" />);
    expect(container.querySelector('svg')).toBeNull();
    await waitFor(() => expect(container.querySelector('svg')).not.toBeNull());
  });
});
