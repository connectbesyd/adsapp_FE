import { type AdminTrends, type InsightMetric } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axisFormat } from './trend-format';
import { TrendsView } from './trends-view';

afterEach(cleanup);

const metric = (values: number[], previousTotal: number, changePercent: number | null): InsightMetric => ({
  total: values.reduce((a, b) => a + b, 0),
  previousTotal,
  changePercent,
  series: values.map((value, i) => ({ date: `2026-12-${20 + i}`, value })),
});
const none = metric([0, 0, 0, 0, 0, 0, 0], 0, null);
const trends: AdminTrends = {
  range: 7,
  from: '2026-12-20',
  to: '2026-12-26',
  metrics: {
    revenue: metric([0, 0, 0, 0, 0, 0, 118], 0, null),
    newShops: metric([1, 0, 0, 2, 0, 0, 3], 4, 50),
    orders: none,
    couponsClaimed: metric([5, 0, 0, 0, 0, 0, 0], 10, -50),
    couponsRedeemed: none,
  },
};
const props = { range: 7 as const, onRangeChange: vi.fn(), trends, state: 'ready' as const, refreshing: false, onRetry: vi.fn() };

describe('overview graphs (A-03)', () => {
  it('shows totals and the change in words, and says when there is nothing to draw', () => {
    render(<TrendsView {...props} />);
    expect(screen.getByRole('group', { name: 'Revenue per day, ₹1.18 in the last 7 days' })).toBeTruthy();
    expect(screen.getByText('Up 50% vs the 7 days before')).toBeTruthy();
    expect(screen.getByText('Down 50% vs the 7 days before')).toBeTruthy();
    expect(screen.getByText('None in the 7 days before')).toBeTruthy();
    expect(screen.getAllByText('Nothing in the last 7 days')).toHaveLength(1);
  });

  it('has a table with every number, today first', () => {
    render(<TrendsView {...props} />);
    fireEvent.click(screen.getByLabelText('Show as table'));
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows).toHaveLength(8);
    expect(rows[1]!.textContent).toBe('Today so far₹1.183000');
    expect(rows[7]!.textContent).toContain('20 Dec');
  });

  it('has no revenue, and still its days, when the API leaves it out (support)', () => {
    const { revenue: _, ...metrics } = trends.metrics;
    render(<TrendsView {...props} trends={{ ...trends, metrics }} />);
    expect(screen.queryByText('Revenue')).toBeNull();
    expect(screen.queryByText(/₹/)).toBeNull();
    fireEvent.click(screen.getByLabelText('Show as table'));
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(8);
    expect(screen.queryByText('Revenue')).toBeNull();
  });

  it('changes the range, and offers a retry when the graphs fail', () => {
    const { rerender } = render(<TrendsView {...props} />);
    fireEvent.click(screen.getByLabelText('90 days'));
    expect(props.onRangeChange).toHaveBeenCalledWith(90);
    rerender(<TrendsView {...props} trends={null} state="error" />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(props.onRetry).toHaveBeenCalled();
  });

  it('writes the whole axis in one unit', () => {
    expect([0, 2500, 5000].map(axisFormat(5000))).toEqual(['0', '2,500', '5,000']);
    expect([0, 5000, 20000].map(axisFormat(20000))).toEqual(['0', '5K', '20K']);
    expect([50000, 250000].map(axisFormat(250000))).toEqual(['0.5 L', '2.5 L']);
  });
});
