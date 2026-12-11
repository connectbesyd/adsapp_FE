'use client';

import { Card, EmptyState, ErrorState, Spinner } from '@adsapp/ui';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { OfferEditor } from '@/features/offers/offer-editor';
import { useOwnerOffers } from '@/queries/shop';

/**
 * The API has no single-offer read for owners, so this walks the 50-a-page
 * list until it finds the offer (ended ones come last).
 */
export default function EditOfferPage() {
  const { id } = useParams<{ id: string }>();
  const offers = useOwnerOffers();
  const offer = offers.data?.offers.find((o) => o.id === id);
  const { hasMore, loadingMore, loadMore } = offers;
  useEffect(() => {
    if (offers.data && !offer && hasMore && !loadingMore) loadMore();
  }, [offers.data, offer, hasMore, loadingMore, loadMore]);

  if (offers.isError) return <Card><ErrorState onRetry={offers.refetch} /></Card>;
  if (offers.isPending || (!offer && (hasMore || loadingMore))) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (!offer) return <Card><EmptyState title="Offer not found" /></Card>;
  return <OfferEditor offer={offer} />;
}
