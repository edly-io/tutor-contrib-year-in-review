import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { getConfig } from '@edx/frontend-platform';

import Logo from './Logo';

jest.mock('@edx/frontend-platform', () => ({ getConfig: jest.fn() }));

const branding = { platform_name: 'Toastmasters International', logo_url: 'https://lms.example.com/logo.png' };

describe('Logo', () => {
  beforeEach(() => {
    getConfig.mockReturnValue({ LOGO_URL: 'https://lms.example.com/broken.png', SITE_NAME: 'My Open edX' });
  });

  it('names the platform from the review branding', () => {
    render(<Logo theme={{ logo_url: 'https://cdn.example.com/t.svg' }} branding={branding} />);
    expect(screen.getByRole('img')).toHaveAttribute('alt', 'Toastmasters International');
    expect(screen.getByRole('img')).toHaveAttribute('src', 'https://cdn.example.com/t.svg');
  });

  it('tries the next logo when one does not load, then shows the name', () => {
    render(<Logo theme={{ logo_url: 'https://cdn.example.com/t.svg' }} branding={branding} plate />);
    fireEvent.error(screen.getByRole('img'));
    expect(screen.getByRole('img')).toHaveAttribute('src', 'https://lms.example.com/broken.png');
    fireEvent.error(screen.getByRole('img'));
    expect(screen.getByRole('img')).toHaveAttribute('src', branding.logo_url);
    fireEvent.error(screen.getByRole('img'));
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('Toastmasters International')).toHaveClass('yir-logo--name', 'yir-logo--plate-light');
  });

  it('keeps working on a plain Open edX: the MFE config logo and SITE_NAME', () => {
    getConfig.mockReturnValue({ LOGO_URL: '/logo.png', SITE_NAME: 'My Open edX' });
    render(<Logo tone="light" />);
    expect(screen.getByRole('img')).toHaveAttribute('src', '/logo.png');
    expect(screen.getByRole('img')).toHaveAttribute('alt', 'My Open edX');
  });
});
