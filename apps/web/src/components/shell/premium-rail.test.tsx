import { type ShopCard } from '@adsapp/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PremiumRail, ShopsRail } from './premium-rail';

const state = vi.hoisted(() => ({
  filters: { appointments: false, delivery: false },
  suggestions: vi.fn(),
}));
vi.mock('@/features/feed/feed-filters', () => ({ useFeedFilters: () => [state.filters] }));
vi.mock('@/lib/location', () => ({
  useBrowseLocation: () => ({ location: { lat: 10, lng: 76 }, radiusKm: 1 }),
}));
vi.mock('@/queries/browse', () => ({ usePremiumSuggestions: state.suggestions }));
vi.mock('./coupons-rail', () => ({ CouponsRail: () => <p>Coupons near you</p> }));

const shop = (n: number) =>
  ({
    id: `s${n}`,
    slug: `shop-${n}`,
    name: `Shop ${n}`,
    category: { slug: 'grocery', name: 'Grocery' },
    location: { lat: 10, lng: 76.01 },
    isOpenNow: true,
  }) as unknown as ShopCard;
const loaded = (count: number) => ({
  isPending: false,
  data: Array.from({ length: count }, (_, i) => shop(i + 1)),
});

beforeEach(() => {
  state.filters = { appointments: false, delivery: false };
  state.suggestions.mockReturnValue(loaded(1));
});
afterEach(cleanup);

describe('Premium shops beside Book a token and Order online', () => {
  it('opens the items of a shop on Order online', () => {
    state.filters.delivery = true;
    render(<PremiumRail />);
    expect(state.suggestions).toHaveBeenLastCalledWith(expect.anything(), 1, 'delivery');
    expect(screen.getByRole('heading').innerHTML).toBe('Shops with online orders');
    expect(screen.getByRole('link', { name: 'Order from Shop 1' }).getAttribute('href')).toBe(
      '/s/shop-1?tab=items',
    );
    expect(screen.getByRole('listitem').textContent).toContain('Open now · 1.1 km');
  });

  it('opens the booking page on Book a token, also with the Order online chip on', () => {
    state.filters = { appointments: true, delivery: true };
    render(<PremiumRail />);
    expect(state.suggestions).toHaveBeenLastCalledWith(expect.anything(), 1, 'book');
    expect(screen.getByRole('heading').innerHTML).toBe('Booking near you');
    expect(screen.getByRole('link', { name: 'Book a token at Shop 1' }).getAttribute('href')).toBe(
      '/s/shop-1/book',
    );
  });

  it('shows six shops at most', () => {
    state.filters.delivery = true;
    state.suggestions.mockReturnValue(loaded(9));
    render(<PremiumRail />);
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });

  it('leaves plain Shops near you to the nearest coupons', () => {
    const { rerender } = render(<ShopsRail />);
    expect(screen.getByText('Coupons near you')).toBeTruthy();
    for (const filters of [
      { appointments: false, delivery: true },
      { appointments: true, delivery: false },
    ]) {
      state.filters = filters;
      rerender(<ShopsRail />);
      expect(screen.queryByText('Coupons near you')).toBeNull();
      expect(screen.getAllByRole('listitem')).toHaveLength(1);
    }
  });

  it('takes no room on plain Shops near you, or when there is nothing to suggest', () => {
    expect(render(<PremiumRail />).container.innerHTML).toBe('');
    state.filters.delivery = true;
    state.suggestions.mockReturnValue(loaded(0));
    expect(render(<PremiumRail />).container.innerHTML).toBe('');
    state.suggestions.mockReturnValue({ isPending: false, isError: true, data: undefined });
    expect(render(<PremiumRail />).container.innerHTML).toBe('');
  });
});
