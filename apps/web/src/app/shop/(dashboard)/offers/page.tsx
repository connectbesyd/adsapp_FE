'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { OffersView } from '@/features/offers/offers-view';
import { useBilling, useOfferActions, useOfferStats, useOwnerOffers, useShopCtx } from '@/queries/shop';

/** Offers and coupons (S-05, S-08, S-09, S-15). */
export default function ShopOffersPage() {
  const router = useRouter();
  const { role } = useShopCtx();
  const offers = useOwnerOffers();
  const stats = useOfferStats(30, role === 'owner');
  const billing = useBilling(role === 'owner');
  const { act } = useOfferActions();
  if (offers.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (offers.isError) return <Card><ErrorState onRetry={offers.refetch} /></Card>;
  return (
    <OffersView
      offers={offers.data?.offers ?? []}
      more={{ hasMore: offers.hasMore, loading: offers.loadingMore, onLoad: offers.loadMore }}
      stats={stats.data ?? null}
      showStats={role === 'owner'}
      usage={billing.data ? { offers: billing.data.usage.offers, coupons: billing.data.usage.coupons } : null}
      usageLoading={billing.isLoading}
      onAction={async (o, a) => {
        await act(o.id, a);
        toast.success(a === 'publish' ? 'Published' : a === 'pause' ? 'Paused' : 'Ended');
      }}
      onUpgrade={() => router.push('/shop/billing')}
    />
  );
}
