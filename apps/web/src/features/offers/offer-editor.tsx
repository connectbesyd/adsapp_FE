'use client';

import { type OfferKind, type OwnerOffer } from '@adsapp/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { uploadCatalogMedia, useItems, useOfferActions, useShopCtx } from '@/queries/shop';
import { CouponForm } from './coupon-form';
import { OfferForm } from './offer-form';

/**
 * Saves the offer, then its coupon (PUT/DELETE …/coupon), then publishes if
 * asked. Each step is the server's decision (OFFER_LOCKED, PLAN_LIMIT_REACHED…).
 * If a later step is refused, the offer is already saved: the id is kept so a
 * retry updates it instead of creating a second one. A coupon-only post
 * (`kind = coupon`) always sends its coupon.
 */
export function OfferEditor({
  offer,
  kind = offer?.kind ?? 'offer',
}: {
  offer: OwnerOffer | null;
  kind?: OfferKind;
}) {
  const noun = kind === 'coupon' ? 'Coupon' : 'Offer';
  const { client, shop } = useShopCtx();
  const items = useItems();
  // The picker lists every item the shop has (50 a page from the server;
  // offer items come first, so linked ones are always in the early pages).
  const { hasMore, loadingMore, loadMore } = items;
  const loaded = items.data?.items.length ?? 0;
  useEffect(() => {
    if (shop.itemsEnabled && hasMore && !loadingMore && loaded < 1000) loadMore();
  }, [shop.itemsEnabled, hasMore, loadingMore, loadMore, loaded]);
  const { save, setCoupon, act } = useOfferActions();
  const router = useRouter();
  const [savedId, setSavedId] = useState<string | null>(offer?.id ?? null);

  // Shared by both forms: save the post, then its coupon, then publish if asked.
  const onSave: Parameters<typeof OfferForm>[0]['onSave'] = async (
    { offer: body, coupon },
    publish,
  ) => {
    const saved = await save(body, savedId);
    setSavedId(saved.id);
    try {
      if (coupon) await setCoupon(saved.id, coupon);
      else if (saved.coupon?.isActive) await setCoupon(saved.id, null);
      if (publish) await act(saved.id, 'publish');
    } catch (e) {
      if (!offer)
        toast.info(
          `The ${noun.toLowerCase()} is saved as a draft. Fix the problem below and save again.`,
        );
      throw e;
    }
    toast.success(publish ? `${noun} published` : `${noun} saved`);
    router.push('/shop/offers');
  };
  // Hidden items stay out of the picker, except ones this post already links: without
  // their checkbox the form dropped them on every save.
  const pickable =
    items.data?.items.filter((i) => !i.isHidden || offer?.items.some((x) => x.id === i.id)) ?? [];

  // A coupon-only post has its own form (owner's design, 21 Dec 2026).
  if (kind === 'coupon') {
    return (
      <CouponForm offer={offer} items={pickable} itemsEnabled={shop.itemsEnabled} onSave={onSave} />
    );
  }
  return (
    <OfferForm
      kind={kind}
      offer={offer}
      items={pickable}
      itemsEnabled={shop.itemsEnabled}
      shopName={shop.name}
      upload={(f, p) => uploadCatalogMedia(client, 'poster', f, p)}
      onSave={onSave}
    />
  );
}
