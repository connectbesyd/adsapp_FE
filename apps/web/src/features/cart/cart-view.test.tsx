import type { OrderCoupon, PublicDelivery, SavedLocation, WalletCoupon } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Cart } from '@/lib/cart';
import { CartView } from './cart-view';
import { couponBlock, estimateTotals } from './totals';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/cart',
}));
afterEach(cleanup);

const line = (itemId: string, name: string, price: number, quantity = 1) => ({
  itemId,
  name,
  price,
  quantity,
  photoUrl: null,
});
const cart: Cart = {
  shopId: 's1',
  shopSlug: 'rani',
  shopName: 'Rani',
  lines: [line('a', 'Kurti', 12000, 2), line('b', 'Dupatta', 8000)],
};
const delivery = { fee: 3000, freeDeliveryAbove: 50000, minOrderValue: null } as PublicDelivery;
const address = {
  id: 'addr1',
  label: 'Home',
  line: '12 MG Road',
  landmark: null,
  area: 'Kakkanad',
  pincode: '682030',
  isDefault: true,
} as SavedLocation;
const coupon = (over: Partial<OrderCoupon> = {}): OrderCoupon => ({
  code: 'ABCD2345',
  title: 'Onam sale',
  discountLabel: '20% off',
  discountType: 'percent',
  discountValue: 20,
  minBill: null,
  expiresAt: '2027-01-10T10:00:00.000Z',
  items: [],
  ...over,
});

function show(over: Partial<Parameters<typeof CartView>[0]> = {}) {
  const props = {
    cart,
    delivery,
    addresses: [address],
    phone: '+919000000002',
    serverTotals: null,
    coupon: null,
    walletCoupons: [],
    onApplyCoupon: vi.fn().mockResolvedValue(undefined),
    onRemoveCoupon: vi.fn(),
    onPlaceOrder: vi.fn().mockResolvedValue(undefined),
    ...over,
  };
  render(<CartView {...props} />);
  return { props, summary: within(screen.getByRole('complementary', { name: 'Order summary' })) };
}

describe('estimateTotals', () => {
  it('takes the coupon off the items, and looks at free delivery before it', () => {
    expect(estimateTotals(cart, delivery, coupon())).toEqual({
      subtotal: 32000,
      deliveryFee: 3000,
      discount: 6400,
      total: 28600,
    });
    expect(estimateTotals(cart, { ...delivery, freeDeliveryAbove: 32000 }, coupon())).toMatchObject(
      { deliveryFee: 0, total: 25600 },
    );
  });

  it('a coupon for some items takes money off only those; an amount off stops at their price', () => {
    const only = { items: [{ id: 'b', name: 'Dupatta' }] };
    expect(estimateTotals(cart, delivery, coupon(only)).discount).toBe(1600);
    const flat = coupon({ ...only, discountType: 'flat', discountValue: 50000 });
    expect(estimateTotals(cart, delivery, flat).discount).toBe(8000);
  });

  it('a minimum bill counts all the items, without delivery; exactly that much is enough', () => {
    const from = (minBill: number, over: Partial<OrderCoupon> = {}) => coupon({ minBill, ...over });
    expect(estimateTotals(cart, delivery, from(32000)).discount).toBe(6400);
    // ₹320 of items + ₹30 delivery doesn't reach ₹330.
    expect(estimateTotals(cart, delivery, from(33000)).discount).toBe(0);
    expect(couponBlock(cart, from(33000))).toEqual({
      reason: 'min_bill',
      minBill: 33000,
      short: 1000,
    });
    // For one item only: the whole cart still counts.
    const dupatta = from(32000, { items: [{ id: 'b', name: 'Dupatta' }] });
    expect(estimateTotals(cart, delivery, dupatta).discount).toBe(1600);
  });
});

describe('CartView', () => {
  it('Enter in the coupon box checks the code and never places the order', async () => {
    const { props, summary } = show();
    const box = summary.getByRole('textbox', { name: 'Coupon code' });
    fireEvent.change(box, { target: { value: 'abcd2345' } });
    // fireEvent returns false when the default (submitting the form) was stopped.
    expect(fireEvent.keyDown(box, { key: 'Enter' })).toBe(false);
    await waitFor(() => expect(props.onApplyCoupon).toHaveBeenCalledWith('abcd2345'));
    expect(props.onPlaceOrder).not.toHaveBeenCalled();
  });

  it('one tap uses a coupon from the wallet', async () => {
    const mine = {
      claimId: 'c1',
      code: 'WXYZ6789',
      offer: { discountLabel: '₹50 off', title: 'New year' },
    } as WalletCoupon;
    const { props, summary } = show({ walletCoupons: [mine] });
    fireEvent.click(summary.getByRole('button', { name: 'Use coupon ₹50 off, New year' }));
    await waitFor(() => expect(props.onApplyCoupon).toHaveBeenCalledWith('WXYZ6789'));
  });

  it('keeps several wallet coupons closed until asked for', () => {
    const mine = ['A', 'B'].map(
      (n) =>
        ({
          claimId: n,
          code: `CODE${n}`,
          offer: { discountLabel: '10% off', title: `Offer ${n}` },
        }) as WalletCoupon,
    );
    const { summary } = show({ walletCoupons: mine });
    expect(summary.queryByRole('list')).toBeNull();
    fireEvent.click(summary.getByRole('button', { name: 'You have 2 coupons from this shop' }));
    expect(summary.getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows the discount and sends the code with the order', async () => {
    const { props, summary } = show({ coupon: coupon() });
    expect(summary.getByText('Coupon discount').nextSibling?.textContent).toBe('−₹64');
    expect(summary.getByText('Total amount').nextSibling?.textContent).toBe('₹286');
    fireEvent.click(summary.getByRole('button', { name: 'Place order' }));
    await waitFor(() =>
      expect(props.onPlaceOrder).toHaveBeenCalledWith(
        { addressId: 'addr1', note: '' },
        { expectedTotal: 28600, couponCode: 'ABCD2345' },
      ),
    );
  });

  it("under the minimum bill: says how much more, and doesn't use the coupon up", async () => {
    const { props, summary } = show({ coupon: coupon({ minBill: 99900 }) });
    expect(summary.getByRole('status').textContent).toBe(
      'Add ₹679 more to use this coupon. It works on bills of ₹999 or more.',
    );
    expect(summary.queryByText('Coupon discount')).toBeNull();
    fireEvent.click(summary.getByRole('button', { name: 'Place order' }));
    await waitFor(() =>
      expect(props.onPlaceOrder).toHaveBeenCalledWith(
        { addressId: 'addr1', note: '' },
        { expectedTotal: 35000, couponCode: null },
      ),
    );
  });

  it("doesn't use up a coupon that is for other items, and says what it is for", async () => {
    const { props, summary } = show({ coupon: coupon({ items: [{ id: 'z', name: 'Saree' }] }) });
    expect(summary.getByText(/This coupon is only for Saree/)).toBeTruthy();
    expect(summary.queryByText('Coupon discount')).toBeNull();
    fireEvent.click(summary.getByRole('button', { name: 'Place order' }));
    await waitFor(() =>
      expect(props.onPlaceOrder).toHaveBeenCalledWith(
        { addressId: 'addr1', note: '' },
        { expectedTotal: 35000, couponCode: null },
      ),
    );
  });
});
