'use client';

import { type OwnerOffer } from '@adsapp/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { uploadCatalogMedia, useItems, useOfferActions, useShopCtx } from '@/queries/shop';
import { OfferForm } from './offer-form';

/**
 * Saves the offer, then its coupon (PUT/DELETE …/coupon), then publishes if
 * asked. Each step is the server's decision (OFFER_LOCKED, PLAN_LIMIT_REACHED…).
 * If a later step is refused, the offer is already saved: the id is kept so a
 * retry updates it instead of creating a second one.
 */
export function OfferEditor({ offer }: { offer: OwnerOffer | null }) {
  const { client, shop } = useShopCtx();
  const items = useItems();
  const { save, setCoupon, act } = useOfferActions();
  const router = useRouter();
  const [savedId, setSavedId] = useState<string | null>(offer?.id ?? null);

  return (
    <OfferForm
      offer={offer}
      items={items.data?.items.filter((i) => !i.isHidden) ?? []}
      itemsEnabled={shop.itemsEnabled}
      upload={(f, p) => uploadCatalogMedia(client, 'poster', f, p)}
      onSave={async ({ offer: body, coupon }, publish) => {
        const saved = await save(body, savedId);
        setSavedId(saved.id);
        try {
          if (coupon) await setCoupon(saved.id, coupon);
          else if (saved.coupon?.isActive) await setCoupon(saved.id, null);
          if (publish) await act(saved.id, 'publish');
        } catch (e) {
          if (!offer) toast.info('The offer is saved as a draft. Fix the problem below and save again.');
          throw e;
        }
        toast.success(publish ? 'Offer published' : 'Offer saved');
        router.push('/shop/offers');
      }}
    />
  );
}
