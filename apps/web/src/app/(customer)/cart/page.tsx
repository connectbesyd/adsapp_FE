'use client';

import { isApiError } from '@adsapp/api';
import { type OrderCoupon, type PublicShop } from '@adsapp/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { useLoginGate } from '@/features/auth/login-gate';
import { CartView } from '@/features/cart/cart-view';
import { type Totals } from '@/features/cart/totals';
import { userApi } from '@/lib/api';
import { cartStore, lineKey, useCart } from '@/lib/cart';
import {
  useCheckOrderCoupon,
  useLocations,
  usePlaceOrder,
  useProfile,
  useWallet,
} from '@/queries/account';

/**
 * Cart and checkout (U-16): POST /orders. The server prices the order.
 * Ordering needs a mobile number verified by a WhatsApp code: asked for
 * before the first order, and again if the server says PHONE_NOT_VERIFIED.
 */
export default function CartPage() {
  return (
    <RequireUser what="your cart" title="Cart">
      <Checkout />
    </RequireUser>
  );
}

function Checkout() {
  const cart = useCart();
  const profile = useProfile();
  const { verifiedPhone } = useLoginGate();
  const router = useRouter();
  const locations = useLocations();
  const place = usePlaceOrder();
  const wallet = useWallet('active');
  const checkCoupon = useCheckOrderCoupon();
  // A coupon belongs to one shop, so it goes when the cart starts again with another one.
  const [applied, setApplied] = useState<{ shopId: string; coupon: OrderCoupon } | null>(null);
  const coupon = applied && applied.shopId === cart?.shopId ? applied.coupon : null;
  // The server's totals from PRICE_CHANGED hold only for the cart they priced:
  // a changed quantity, a removed line or another coupon goes back to the estimate.
  const [priced, setPriced] = useState<{ totals: Totals; cart: string } | null>(null);
  const cartKey = [
    coupon?.code,
    ...(cart?.lines.map((l) => `${lineKey(l)}x${l.quantity}`) ?? []),
  ].join(',');
  const serverTotals = priced && priced.cart === cartKey ? priced.totals : null;
  // The shop's live delivery settings (fee, minimum) for the estimate; null = not delivering.
  const shop = useQuery({
    queryKey: ['shop', cart?.shopSlug, 'cart'],
    enabled: !!cart,
    queryFn: () => userApi.get<PublicShop>(`/browse/shops/${cart!.shopSlug}`, { schema: 'publicShopSchema' }),
  });

  return (
    <CartView
      cart={cart}
      delivery={shop.data?.delivery ?? null}
      deliveryLoading={shop.isPending && !!cart}
      addresses={locations.data?.locations ?? []}
      phone={profile.data?.phoneVerified ? profile.data.phone : null}
      serverTotals={serverTotals}
      coupon={coupon}
      walletCoupons={wallet.data?.coupons.filter((c) => c.shop.id === cart?.shopId) ?? []}
      onApplyCoupon={async (code) => {
        if (!cart) return;
        const checked = await checkCoupon.mutateAsync({ shopId: cart.shopId, code });
        setApplied({ shopId: cart.shopId, coupon: checked });
      }}
      onRemoveCoupon={() => setApplied(null)}
      onPlaceOrder={async (v, { expectedTotal, couponCode }) => {
        if (!cart) return;
        const why = 'The shop calls this number about your order.';
        if (!(await verifiedPhone(why))) return;
        const body = {
          shopId: cart.shopId,
          addressId: v.addressId,
          items: cart.lines.map((l) => ({ itemId: l.itemId, variantId: l.variantId ?? null, quantity: l.quantity })),
          note: v.note || null,
          couponCode,
          expectedTotal,
        };
        try {
          let order;
          try {
            order = await place.mutateAsync(body);
          } catch (e) {
            // Our copy of the profile was out of date: verify, then try once more.
            if (!isApiError(e, 'PHONE_NOT_VERIFIED') || !(await verifiedPhone(why, { recheck: true }))) throw e;
            order = await place.mutateAsync(body);
          }
          cartStore.clear();
          toast.success(`Order #${order.number} placed. The shop will confirm it.`);
          router.push(`/orders/${order.id}`);
        } catch (e) {
          if (isApiError(e, 'PRICE_CHANGED')) {
            setPriced({ cart: cartKey, totals: { subtotal: e.detail<number>('subtotal')!, deliveryFee: e.detail<number>('deliveryFee')!, discount: e.detail<number>('discount') ?? 0, total: e.detail<number>('total')! } });
          }
          // Used elsewhere or expired meanwhile: show the total without it.
          if (isApiError(e, 'ORDER_COUPON_INVALID')) setApplied(null);
          if (isApiError(e, 'ITEM_UNAVAILABLE')) {
            cartStore.remove(e.detail<string[]>('itemIds') ?? [], e.detail<{ itemId: string; variantId: string | null }[]>('lines'));
          }
          throw e;
        }
      }}
    />
  );
}
