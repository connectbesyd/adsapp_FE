'use client';

import { isApiError } from '@adsapp/api';
import { Card, EmptyState, ErrorState, Spinner } from '@adsapp/ui';
import { useParams } from 'next/navigation';
import { OfferEditor } from '@/features/offers/offer-editor';
import { useOwnerOffer } from '@/queries/shop';

/** Edit an offer: `GET /shop/offers/:id` (another shop's, a purged post or a bad id is "not found"). */
export default function EditOfferPage() {
  const { id } = useParams<{ id: string }>();
  const offer = useOwnerOffer(id);

  if (offer.isError)
    return isApiError(offer.error, 'NOT_FOUND') || isApiError(offer.error, 'BAD_REQUEST') || isApiError(offer.error, 'VALIDATION_FAILED') ? (
      <Card><EmptyState title="Offer not found" /></Card>
    ) : (
      <Card><ErrorState onRetry={() => void offer.refetch()} /></Card>
    );
  if (offer.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  return <OfferEditor offer={offer.data} />;
}
