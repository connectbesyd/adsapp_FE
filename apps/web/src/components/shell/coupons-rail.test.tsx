import { type FeedItem } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CouponsRail } from './coupons-rail';

const state = vi.hoisted(() => ({
  status: 'authenticated',
  nearby: vi.fn(),
  wallet: {} as Record<string, unknown>,
  claim: vi.fn(),
}));
vi.mock('@/lib/session', () => ({ useUserSession: () => ({ status: state.status }) }));
vi.mock('@/lib/location', () => ({
  useBrowseLocation: () => ({ location: { lat: 10, lng: 76 }, radiusKm: 1 }),
}));
vi.mock('@/queries/browse', () => ({ useNearbyCoupons: state.nearby }));
vi.mock('@/queries/account', () => ({ useWallet: (status: string) => state.wallet[status] }));
vi.mock('@/queries/actions', () => ({
  useClaimCoupon: () => ({ claim: state.claim, claimingId: null }),
}));

const coupon = (n: number, over: Partial<FeedItem> = {}) =>
  ({
    offer: {
      id: `o${n}`,
      kind: 'coupon',
      title: `Coupon ${n}`,
      discountLabel: '20% off',
      validTo: '2099-01-01T00:00:00.000Z',
    },
    coupon: { id: `c${n}`, remaining: 5 },
    shop: { id: `s${n}`, slug: `shop-${n}`, name: `Shop ${n}`, location: { lat: 10, lng: 76.01 } },
    ownShop: false,
    ...over,
  }) as unknown as FeedItem;
const near = (...data: FeedItem[]) => state.nearby.mockReturnValue({ isPending: false, data });
const holds = (...offerIds: string[]) => ({
  isPending: false,
  data: { coupons: offerIds.map((id) => ({ offer: { id } })) },
});

beforeEach(() => {
  state.status = 'authenticated';
  state.wallet = { active: holds(), redeemed: holds() };
  state.claim.mockReset();
});
afterEach(cleanup);

describe('Nearest coupons beside the coupon wallet', () => {
  it('leaves out coupons already in the wallet, used ones, and those of the own shop', () => {
    near(coupon(1), coupon(2), coupon(3, { ownShop: true }), coupon(4));
    state.wallet = { active: holds('o1'), redeemed: holds('o2') };
    render(<CouponsRail />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('listitem').textContent).toContain('Shop 4 · 1.1 km');
    expect(screen.getByRole('link', { name: 'Coupon 4' }).getAttribute('href')).toBe(
      '/s/shop-4/offers/o4',
    );
  });

  it('gets the coupon that was tapped', () => {
    near(coupon(1), coupon(2));
    render(<CouponsRail />);
    fireEvent.click(screen.getByRole('button', { name: 'Get coupon: Coupon 2' }));
    expect(state.claim).toHaveBeenCalledExactlyOnceWith({
      couponId: 'c2',
      offerId: 'o2',
      shopId: 's2',
    });
  });

  it('shows five at most, in the order they came', () => {
    near(...[1, 2, 3, 4, 5, 6, 7].map((n) => coupon(n)));
    render(<CouponsRail />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(
      [1, 2, 3, 4, 5].map((n) => `Get coupon: Coupon ${n}`),
    );
  });

  it('waits for the wallet before showing any, but not for a guest or a wallet that failed', () => {
    near(coupon(1));
    state.wallet = { active: holds(), redeemed: { isPending: true } };
    const { rerender } = render(<CouponsRail />);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    state.wallet = { active: holds(), redeemed: { isPending: false, isError: true } };
    rerender(<CouponsRail />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    state.status = 'anonymous';
    state.wallet = { active: { isPending: true }, redeemed: { isPending: true } };
    rerender(<CouponsRail />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('takes no room when there is nothing to get, or the list fails', () => {
    near(coupon(1));
    state.wallet = { active: holds('o1'), redeemed: holds() };
    expect(render(<CouponsRail />).container.innerHTML).toBe('');
    state.nearby.mockReturnValue({ isPending: false, isError: true, data: undefined });
    expect(render(<CouponsRail />).container.innerHTML).toBe('');
  });
});
