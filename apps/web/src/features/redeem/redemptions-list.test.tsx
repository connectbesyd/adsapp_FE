import type { Redemption, RedemptionList } from '@adsapp/shared';
import { pageNumbers } from '@adsapp/ui';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RedemptionsList } from './redemptions-list';

beforeAll(() => {
  // jsdom has no scrollIntoView.
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

const rows = (n: number): Redemption[] =>
  Array.from({ length: n }, (_, i) => ({
    claimId: `c${i}`,
    code: `CODE${i}`,
    customerFirstName: `Asha${i}`,
    offerTitle: 'Onam offer',
    discountLabel: '20% off',
    redeemedAt: '2026-12-10T10:00:00.000Z',
    redeemedBy: 'Dom',
    order: null,
  }));
const list = (over: Partial<RedemptionList> = {}): RedemptionList => ({
  redemptions: rows(10),
  page: 1,
  pages: 4,
  total: 34,
  todayCount: 0,
  ...over,
});

function show(over: Partial<Parameters<typeof RedemptionsList>[0]> = {}) {
  const props = {
    data: list(),
    error: false,
    onRetry: vi.fn(),
    search: '',
    onSearch: vi.fn(),
    onPage: vi.fn(),
    ...over,
  };
  return { ...render(<RedemptionsList {...props} />), props };
}

describe('RedemptionsList', () => {
  it('shows five, then every one in numbered pages after "See all"', () => {
    const { props } = show();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.queryByRole('navigation')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'See all' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
    expect(screen.getByText('1–10 of 34')).toBeTruthy();
    const pages = within(screen.getByRole('navigation', { name: 'Redemption pages' }));
    expect(pages.getByRole('button', { name: 'Page 1' }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(pages.getByRole('button', { name: 'Page 3' }));
    expect(props.onPage).toHaveBeenLastCalledWith(3);

    fireEvent.click(screen.getByRole('button', { name: 'Show less' }));
    expect(props.onPage).toHaveBeenLastCalledWith(1);
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });

  it('shows the code, and the online order it was used on instead of who redeemed it', () => {
    const [counter, online] = rows(2) as [Redemption, Redemption];
    show({
      data: list({
        redemptions: [counter, { ...online, redeemedBy: null, order: { id: 'o1', number: 10234 } }],
        total: 2,
        pages: 1,
      }),
    });
    const [first, second] = screen.getAllByRole('listitem') as [HTMLElement, HTMLElement];
    expect(first.textContent).toContain('Code CODE0 · Redeemed by Dom');
    expect(second.textContent).toContain('Code CODE1 · Used on online order #10234');
    expect(within(second).getByRole('link').getAttribute('href')).toBe('/shop/orders/o1');
  });

  it('shows search results in pages without "See all"', () => {
    const { props } = show({ search: 'onam', data: list({ total: 12, pages: 2 }) });
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
    expect(screen.queryByRole('button', { name: 'See all' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Page 2' })).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search redemptions' }), {
      target: { value: 'asha' },
    });
    expect(props.onSearch).toHaveBeenLastCalledWith('asha');
  });

  it('says when nothing matches, and never "None yet" while the full list loads back', () => {
    const none = list({ redemptions: [], pages: 0, total: 0 });
    const { rerender, props } = show({ search: 'zzz', data: none });
    expect(screen.getByText('No redemptions match.')).toBeTruthy();
    rerender(<RedemptionsList {...props} search="" fetching />);
    expect(screen.queryByText(/None yet/)).toBeNull();
    rerender(<RedemptionsList {...props} search="" />);
    expect(screen.getByText(/None yet/)).toBeTruthy();
  });
});

describe('pageNumbers', () => {
  it('lists up to 7 pages, then keeps 7 places with gaps', () => {
    expect(pageNumbers(2, 4)).toEqual([1, 2, 3, 4]);
    expect(pageNumbers(1, 12)).toEqual([1, 2, 3, 4, 5, null, 12]);
    expect(pageNumbers(6, 12)).toEqual([1, null, 5, 6, 7, null, 12]);
    expect(pageNumbers(12, 12)).toEqual([1, null, 8, 9, 10, 11, 12]);
  });
});
