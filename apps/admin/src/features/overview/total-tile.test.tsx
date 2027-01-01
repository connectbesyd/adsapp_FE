import { type InsightMetric } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Store } from '@/components/icons';
import { runningTotal, TotalTile } from './total-tile';

// The series below ends on 27 Dec 2026: that day is "today", and its dates
// carry no year. Only Date is faked, so pointer events keep real timers.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-27T12:00:00+05:30'));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const added = (values: number[]): InsightMetric => ({
  total: values.reduce((a, b) => a + b, 0),
  previousTotal: 0,
  changePercent: null,
  series: values.map((value, i) => ({ date: `2026-12-${24 + i}`, value })),
});
const props = { label: 'Total shops', format: (n: number) => n.toLocaleString('en-IN'), sub: '501 live', icon: Store, href: '/shops' };

describe('totals of the blue card (A-03)', () => {
  it('walks back from the total to what it was each day', () => {
    expect(runningTotal(502, added([1, 0, 3, 2]).series).map((p) => p.value)).toEqual([497, 497, 500, 502]);
    // The total and the days are read a moment apart: never under 0.
    expect(runningTotal(1, added([0, 0, 2]).series).map((p) => p.value)).toEqual([0, 0, 1]);
  });

  it('draws the graph beside the number, and says a day when pointed at', () => {
    const { container } = render(<TotalTile {...props} total={502} added={added([1, 0, 3, 2])} />);
    screen.getByText('502');
    screen.getByText('+6 in 4 days');
    const plot = screen.getByRole('img', { name: 'Total shops per day: 497 on Thu, 24 Dec, 502 today' });
    plot.getBoundingClientRect = () => ({ left: 0, width: 300 }) as DOMRect;
    // jsdom has no PointerEvent: a mouse event of that name carries clientX.
    const point = (type: string, clientX: number) => fireEvent(container.firstElementChild!, new MouseEvent(type, { clientX, bubbles: true }));
    point('pointermove', 210);
    expect(plot.textContent).toBe('500 Sat, 26 Dec');
    point('pointermove', 900);
    expect(plot.textContent).toBe('502 today so far');
    // The whole tile still opens the shops.
    expect(screen.getByRole('link', { name: 'Total shops' }).getAttribute('href')).toBe('/shops');
  });

  it('draws a total that never changed, and keeps the number when the graph is missing', () => {
    const { rerender } = render(<TotalTile {...props} total={0} added={added([0, 0, 0])} />);
    screen.getByText('No change in 3 days');
    rerender(<TotalTile {...props} total={7} added={null} />);
    screen.getByText('7');
    expect(screen.queryByRole('img')).toBeNull();
    rerender(<TotalTile {...props} total={undefined} added={undefined} />);
    screen.getByText('–');
  });
});
