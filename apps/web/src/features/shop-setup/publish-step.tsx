'use client';

import { type OwnerShop, type PublicShop } from '@adsapp/shared';
import { Button, Checkbox, Notice } from '@adsapp/ui';
import { CheckCircle2, Circle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { errorMessage, isApiError } from '@adsapp/api';
import { ShopHero } from '@/features/shop-page/shop-hero';
import { MISSING_TEXT } from '@/features/shop-dashboard/status-card';

/** The shop as customers will see it, from the owner's view of it. */
function toPreview(shop: OwnerShop): PublicShop {
  return {
    id: shop.id,
    slug: shop.slug,
    name: shop.name,
    description: shop.description,
    category: shop.category ? { slug: shop.category.slug, name: shop.category.name } : null,
    place: shop.place,
    logo: shop.logo,
    signboardPhoto: shop.signboardPhoto,
    bannerImage: shop.bannerImage,
    photos: shop.photos,
    location: shop.location,
    addressLine: shop.addressLine,
    landmark: shop.landmark,
    pincode: shop.pincode,
    timings: shop.timings,
    isOpenNow: true,
    whatsapp: shop.whatsapp,
    landline: shop.landline,
    social: shop.social,
    followerCount: 0,
    isFollowing: null,
    // The preview shows what customers see: no owner buttons.
    isOwner: false,
    isSaved: null,
    delivery: null,
    takesAppointments: false,
    offers: [],
    items: [],
    itemsHasMore: false,
    events: [],
  };
}

/**
 * Last step (S-02): preview, what's still missing (from the server), shop
 * terms, Publish. The shop goes live 1 hour after publishing.
 */
export function PublishStep({ shop, onPublish, onBack }: { shop: OwnerShop; onPublish: () => Promise<void>; onBack: () => void }) {
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missing = shop.statusCard.missing;
  const required = Object.entries(MISSING_TEXT) as [keyof typeof MISSING_TEXT, (typeof MISSING_TEXT)[keyof typeof MISSING_TEXT]][];

  return (
    <div className="flex flex-col gap-5">
      <div className="pointer-events-none overflow-hidden rounded-card ring-1 ring-line" aria-label="Preview of your shop page">
        <ShopHero shop={toPreview(shop)} distanceM={null} following={false} followBusy={false} onFollow={() => undefined} onReport={() => undefined} />
      </div>

      <div className="flex flex-col gap-2">
        <p className="font-semibold">Needed to publish</p>
        <ul className="flex flex-col gap-1.5">
          {required.map(([key, r]) => {
            const done = !missing.includes(key);
            return (
              <li key={key} className="flex items-center gap-2 text-sm">
                {done ? <CheckCircle2 className="size-5 text-success" aria-hidden /> : <Circle className="size-5 text-muted" aria-hidden />}
                <span className={done ? '' : 'text-muted'}>{r.label}</span>
                {!done && (
                  <Link href={`/shop/setup/${r.step}`} className="text-sm font-semibold text-primary-ink hover:underline">
                    Add
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <Notice tone="info">After you publish, your shop goes live in 1 hour. You can add offers, coupons and items while you wait.</Notice>
      <Checkbox
        checked={accepted}
        onChange={(e) => setAccepted(e.target.checked)}
        label={
          <>
            I accept the <Link href="/terms" className="font-semibold text-primary-ink underline">shop terms</Link>. My offers are genuine and I will honour them.
          </>
        }
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} disabled={busy}>
          Back
        </Button>
        <Button
          size="lg"
          className="ml-auto"
          loading={busy}
          disabled={!accepted}
          onClick={() => {
            setBusy(true);
            setError(null);
            onPublish()
              .catch((e: unknown) => {
                const fields = isApiError(e, 'SHOP_INCOMPLETE') ? e.detail<string[]>('missing') : null;
                const labels = fields?.map((f) => MISSING_TEXT[f as keyof typeof MISSING_TEXT]?.label ?? f);
                setError(labels?.length ? `Still missing: ${labels.join(', ')}.` : errorMessage(e));
              })
              .finally(() => setBusy(false));
          }}
        >
          Publish my shop
        </Button>
      </div>
    </div>
  );
}
