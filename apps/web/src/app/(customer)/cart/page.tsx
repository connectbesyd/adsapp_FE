'use client';

import { isApiError } from '@adsapp/api';
import { type PublicShop, publicShopSchema } from '@adsapp/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { CartView, type Totals } from '@/features/cart/cart-view';
import { userApi } from '@/lib/api';
import { cartStore, useCart } from '@/lib/cart';
import { useUserSession } from '@/lib/session';
import { useLocations, usePlaceOrder } from '@/queries/account';

/** Cart and checkout (U-16): POST /orders. The server prices the order. */
export default function CartPage() {
  return (
    <RequireUser what="your cart">
      <Checkout />
    </RequireUser>
  );
}

function Checkout() {
  const cart = useCart();
  const session = useUserSession();
  const router = useRouter();
  const locations = useLocations();
  const place = usePlaceOrder();
  const [serverTotals, setServerTotals] = useState<Totals | null>(null);
  const [phoneAsked, setPhoneAsked] = useState(false);
  // The shop's live delivery settings (fee, minimum) for the estimate; null = not delivering.
  const shop = useQuery({
    queryKey: ['shop', cart?.shopSlug, 'cart'],
    enabled: !!cart,
    queryFn: () => userApi.get<PublicShop>(`/browse/shops/${cart!.shopSlug}`, { schema: publicShopSchema }),
  });

  return (
    <CartView
      cart={cart}
      delivery={shop.data?.delivery ?? null}
      addresses={locations.data?.locations ?? []}
      askPhone={phoneAsked || !session.user?.phone}
      serverTotals={serverTotals}
      onPlaceOrder={async (v, expectedTotal) => {
        if (!cart) return;
        try {
          const order = await place.mutateAsync({
            shopId: cart.shopId,
            addressId: v.addressId,
            items: cart.lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity })),
            note: v.note || null,
            contactPhone: v.contactPhone || null,
            expectedTotal,
          });
          cartStore.clear();
          toast.success(`Order #${order.number} placed. The shop will confirm it.`);
          router.push(`/orders/${order.id}`);
        } catch (e) {
          if (isApiError(e, 'PRICE_CHANGED')) {
            setServerTotals({ subtotal: e.detail<number>('subtotal')!, deliveryFee: e.detail<number>('deliveryFee')!, total: e.detail<number>('total')! });
          }
          if (isApiError(e, 'ITEM_UNAVAILABLE')) cartStore.remove(e.detail<string[]>('itemIds') ?? []);
          if (isApiError(e, 'PHONE_REQUIRED')) setPhoneAsked(true);
          throw e;
        }
      }}
    />
  );
}
