'use client';

import { Card, EmptyState, Spinner } from '@adsapp/ui';
import { useParams } from 'next/navigation';
import { OfferEditor } from '@/features/offers/offer-editor';
import { useOwnerOffers } from '@/queries/shop';

export default function EditOfferPage() {
  const { id } = useParams<{ id: string }>();
  const offers = useOwnerOffers();
  if (offers.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  const offer = offers.data?.offers.find((o) => o.id === id);
  if (!offer) return <Card><EmptyState title="Offer not found" /></Card>;
  return <OfferEditor offer={offer} />;
}
