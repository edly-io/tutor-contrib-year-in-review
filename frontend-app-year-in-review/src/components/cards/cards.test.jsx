import React from 'react';
import {
  act, render, screen, waitFor,
} from '@testing-library/react';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import { AnimationProvider } from '../../animations';
import GenericCard from './GenericCard';
import HeatmapCard from './HeatmapCard';
import HighlightCard from './HighlightCard';
import ListCard, { MAX_CHIPS } from './ListCard';
import NumberCard from './NumberCard';
import PairCard, { MAX_PARTS, pairParts } from './PairCard';

const renderCard = (ui, level) => render(
  <IntlProvider locale="en"><AnimationProvider level={level} variants={{ number: { duration: 0.05 } }}>{ui}</AnimationProvider></IntlProvider>,
);

const bringIntoView = () => act(() => {
  global.IntersectionObserverMock.instances.forEach((observer) => observer.trigger());
});

describe('NumberCard', () => {
  it('shows a streak in days with its dates', () => {
    renderCard(<NumberCard stat={{
      id: 'longest_streak',
      type: 'number',
      title: 'Longest streak',
      data: {
        value: 12, unit: 'days', start: '2026-03-01', end: '2026-03-12',
      },
    }}
    />, 'off');
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('days')).toBeInTheDocument();
    expect(screen.getByText('Mar 1 - Mar 12')).toBeInTheDocument();
  });

  it('counts up when it scrolls into view, then keeps only the final value', async () => {
    const { container } = renderCard(
      <NumberCard stat={{
        id: 'units', type: 'number', title: 'Units', data: { value: 1200 },
      }}
      />,
    );
    expect(container.querySelector('.yir-count__digits')).toHaveTextContent('0');
    bringIntoView();
    await waitFor(() => expect(container.querySelector('.yir-count__digits')).toBeNull());
    expect(screen.getByText('1,200')).toBeInTheDocument();
  });
});

describe('PairCard', () => {
  const feedback = (values) => ({
    id: 'feedback', type: 'pair', title: 'Feedback', data: { values },
  });

  it('shows each part as a list item with its number and label, and decorative bars', () => {
    const { container } = renderCard(<PairCard stat={feedback([
      { label: 'given', value: 1200 }, { label: 'received', value: 600 },
    ])}
    />, 'off');
    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['1,200given', '600received']);
    expect(container.querySelector('.yir-pair')).toHaveAttribute('data-parts', '2');
    // One divider, between the parts; dividers and bars are hidden from assistive tech.
    expect(container.querySelectorAll('.yir-pair__divider')).toHaveLength(1);
    container.querySelectorAll('.yir-pair__divider, .yir-pair__track')
      .forEach((element) => expect(element).toHaveAttribute('aria-hidden', 'true'));
    // Bars show each part's share of the largest.
    const bars = [...container.querySelectorAll('.yir-pair__bar')].map((bar) => bar.style.width);
    expect(bars).toEqual(['100%', '50%']);
  });

  it('keeps at most three numeric parts', () => {
    const parts = pairParts({
      values: [
        { label: 'a', value: 1 }, { label: 'b', value: 'x' }, null, { label: 'c', value: 0 },
        { label: 'd', value: 4 }, { label: 'e', value: 5 },
      ],
    });
    expect(parts.map((p) => p.label)).toEqual(['a', 'c', 'd']);
    expect(parts).toHaveLength(MAX_PARTS);
    expect(pairParts({})).toEqual([]);
  });

  it('gives all-zero parts empty bars', () => {
    const { container } = renderCard(<PairCard stat={feedback([
      { label: 'given', value: 0 }, { label: 'received', value: 0 },
    ])}
    />, 'off');
    expect([...container.querySelectorAll('.yir-pair__bar')].map((bar) => bar.style.width)).toEqual(['0%', '0%']);
  });

  it('counts the numbers up when in view, then keeps the final values', async () => {
    const { container } = renderCard(<PairCard stat={feedback([
      { label: 'given', value: 12 }, { label: 'received', value: 8 },
    ])}
    />);
    expect(container.querySelectorAll('.yir-count__digits')).toHaveLength(2);
    bringIntoView();
    await waitFor(() => expect(container.querySelector('.yir-count__digits')).toBeNull());
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['12given', '8received']);
  });
});

describe('HighlightCard', () => {
  it('shows a text value with its label and bursts confetti', () => {
    renderCard(<HighlightCard stat={{
      id: 'badge', type: 'highlight', title: 'Top badge', data: { value: 'Gold', label: 'Speaker of the year' },
    }}
    />);
    expect(screen.getByText('Gold')).toBeInTheDocument();
    expect(screen.getByText('Speaker of the year')).toBeInTheDocument();
    expect(screen.getByTestId('confetti')).toBeInTheDocument();
  });
});

describe('HeatmapCard', () => {
  it('summarises the calendar in text and hides the decorative grid', () => {
    const { container } = renderCard(<HeatmapCard stat={{
      id: 'activity_heatmap',
      type: 'heatmap',
      title: 'Your learning calendar',
      data: { days: { '2026-01-05': 2, '2026-02-10': 5, '2026-02-11': 0 } },
    }}
    />, 'off');
    expect(screen.getByText('2 active days')).toBeInTheDocument();
    expect(screen.getByText('Busiest day: February 10 (5)')).toBeInTheDocument();
    expect(container.querySelector('.yir-heatmap-frame')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('.yir-heatmap__days .yir-day[data-level]')).toHaveLength(365);
    expect(container.querySelectorAll('.yir-heatmap__months span')).toHaveLength(12);
  });
});

describe('ListCard', () => {
  it('shows at most a few chips and counts the rest', () => {
    const items = Array.from({ length: MAX_CHIPS + 2 }, (_, i) => ({ id: `c${i}`, label: `Course ${i}` }));
    const { container } = renderCard(<ListCard stat={{
      id: 'courses_enrolled', type: 'list', title: 'Courses', data: { value: 12, items },
    }}
    />, 'off');
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(container.querySelectorAll('.yir-chip')).toHaveLength(MAX_CHIPS);
    expect(screen.getByText(`and ${12 - MAX_CHIPS} more`)).toBeInTheDocument();
  });
});

describe('GenericCard', () => {
  it('shows any value with its unit and label', () => {
    renderCard(<GenericCard stat={{
      id: 'x', type: 'radar', title: 'X', data: { value: 1, unit: 'days', label: 'Since June' },
    }}
    />, 'off');
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('day')).toBeInTheDocument();
    expect(screen.getByText('Since June')).toBeInTheDocument();
  });
});
