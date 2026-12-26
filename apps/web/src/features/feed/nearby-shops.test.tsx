import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NearbyShops } from './nearby-shops';

const useShopList = vi.hoisted(() => vi.fn());
vi.mock('@/queries/browse', () => ({ useShopList }));
afterEach(cleanup);

const at = { lat: 10, lng: 76, label: 'Kochi', source: 'pin' } as never;
const shop = (n: number) => ({
  id: `s${n}`, slug: `s-${n}`, name: `Shop ${n}`, logo: null, category: null, location: { lat: 10, lng: 76 },
  distanceM: 100, isOpenNow: true, liveOffers: 0, liveCoupons: 0, followerCount: 0, signboardPhoto: null,
});
const list = (items: unknown[]) => ({ isPending: false, isError: false, hasNextPage: false, data: { pages: [{ items }] } });
const filters = { category: 'bakery', openNow: true };

describe('shops after the feed ends', () => {
  it('lists the nearest shops in the chosen place, category and "open now"', () => {
    useShopList.mockReturnValue(list([shop(1), shop(2)]));
    render(<NearbyShops location={at} radiusKm={5} filters={filters} afterPosts />);
    expect(useShopList).toHaveBeenCalledWith(at, 5, filters);
    expect(screen.getByRole('heading', { name: 'Shops near you' })).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText(/seen all the offers/)).toBeTruthy();
    expect(screen.getByText('Search up to 10 km to see more')).toBeTruthy();
  });

  it('with no shop in range offers a bigger distance, and nothing at the largest', () => {
    useShopList.mockReturnValue(list([]));
    const { container, rerender } = render(<NearbyShops location={at} radiusKm={5} filters={filters} afterPosts={false} />);
    expect(screen.getByText('No shops within 5 km')).toBeTruthy();
    rerender(<NearbyShops location={at} radiusKm={50} filters={filters} afterPosts={false} />);
    expect(container.textContent).toBe('');
  });
});
