import {
  couponAmount,
  couponDiscount,
  minBillShort,
  type OrderCoupon,
  type PublicDelivery,
} from '@adsapp/shared';
import { type Cart, cartSubtotal } from '@/lib/cart';

export interface Totals {
  subtotal: number;
  deliveryFee: number;
  /** What the coupon takes off the items; 0 without one, or while it can't be used (`couponBlock`). */
  discount: number;
  total: number;
}

const priced = (cart: Cart) =>
  cart.lines.map((l) => ({ itemId: l.itemId, lineTotal: l.price * l.quantity }));

/** Why the coupon takes nothing off this cart yet; null when it does. The server checks the same. */
export type CouponBlock =
  { reason: 'items'; names: string[] } | { reason: 'min_bill'; minBill: number; short: number };

export function couponBlock(cart: Cart | null, coupon: OrderCoupon | null): CouponBlock | null {
  if (!cart || !coupon) return null;
  const lines = priced(cart);
  const ids = coupon.items.map((i) => i.id);
  if (couponAmount(ids, lines) === 0)
    return { reason: 'items', names: coupon.items.map((i) => i.name) };
  const short = minBillShort(coupon.minBill, lines);
  return coupon.minBill && short > 0
    ? { reason: 'min_bill', minBill: coupon.minBill, short }
    : null;
}

/**
 * What the order will cost, from the prices in the cart, the shop's public delivery settings and
 * the coupon the server checked. Only an estimate: the server's total wins (PRICE_CHANGED). As on
 * the server, free delivery looks at the subtotal before the coupon.
 */
export function estimateTotals(
  cart: Cart | null,
  delivery: PublicDelivery | null,
  coupon: OrderCoupon | null = null,
): Totals {
  const subtotal = cartSubtotal(cart);
  const free = delivery?.freeDeliveryAbove != null && subtotal >= delivery.freeDeliveryAbove;
  const deliveryFee = delivery && !free ? delivery.fee : 0;
  const discount =
    cart && coupon && !couponBlock(cart, coupon)
      ? (couponDiscount(
          coupon,
          couponAmount(
            coupon.items.map((i) => i.id),
            priced(cart),
          ),
        ) ?? 0)
      : 0;
  return { subtotal, deliveryFee, discount, total: subtotal + deliveryFee - discount };
}
