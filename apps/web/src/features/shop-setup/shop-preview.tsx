'use client';

import { type Media, type OwnerShop, type PublicShop } from '@adsapp/shared';
import { Badge, Card, cn } from '@adsapp/ui';
import { ChevronDown, Eye } from 'lucide-react';
import { type ReactNode } from 'react';
import { type UploadedImage } from '@/components/image-field';
import { ShopHero } from '@/features/shop-page/shop-hero';

/** What a form has typed but not saved yet, shown in the preview before Save. */
export type ShopDraft = Partial<
  Pick<
    PublicShop,
    | 'name'
    | 'description'
    | 'category'
    | 'logo'
    | 'signboardPhoto'
    | 'bannerImage'
    | 'photos'
    | 'location'
    | 'addressLine'
    | 'landmark'
    | 'pincode'
    | 'timings'
    | 'whatsapp'
    | 'landline'
    | 'social'
  >
>;

/** A just-uploaded picture has only its local URL: use it for every size. */
export function asMedia(img: UploadedImage | Media | null): Media | null {
  if (!img) return null;
  return 'sizes' in img
    ? img
    : { key: img.key, url: img.url, sizes: { sm: img.url, md: img.url, lg: img.url } };
}

/** The shop as customers will see it: the owner's saved shop (none before step 1 saves), with the unsaved edits on top. */
export function toPreview(shop: OwnerShop | null, draft: ShopDraft = {}): PublicShop {
  return {
    id: shop?.id ?? 'preview',
    slug: shop?.slug ?? 'preview',
    name: shop?.name ?? '',
    description: shop?.description ?? null,
    category: shop?.category ? { slug: shop.category.slug, name: shop.category.name } : null,
    place: shop?.place ?? null,
    logo: shop?.logo ?? null,
    signboardPhoto: shop?.signboardPhoto ?? null,
    bannerImage: shop?.bannerImage ?? null,
    photos: shop?.photos ?? [],
    location: shop?.location ?? null,
    addressLine: shop?.addressLine ?? null,
    landmark: shop?.landmark ?? null,
    pincode: shop?.pincode ?? null,
    timings: shop?.timings ?? null,
    isOpenNow: true,
    whatsapp: shop?.whatsapp ?? null,
    landline: shop?.landline ?? null,
    social: shop?.social ?? { instagram: null, facebook: null, youtube: null, linkedin: null },
    followerCount: shop?.followerCount ?? 0,
    isFollowing: null,
    // What customers see: no owner buttons.
    isOwner: false,
    isSaved: null,
    delivery: null,
    takesAppointments: false,
    offers: [],
    items: [],
    itemsHasMore: false,
    events: [],
    ...draft,
  };
}

/**
 * The top of the shop page, exactly as customers get it (ShopHero), not clickable.
 * On phones a grey frame takes the hero's phone-only pull-outs, so it looks like the real page;
 * beside the form on a computer (`bare`) it is just the cards, no frame (22 Dec 2026), at 3/4 size.
 */
function HeroFrame({
  shop,
  draft,
  bare,
}: {
  shop: OwnerShop | null;
  draft: ShopDraft;
  bare?: boolean;
}) {
  const preview = toPreview(shop, draft);
  if (!preview.name.trim()) preview.name = 'Your shop name';
  return (
    <div
      inert
      className={cn(
        'pointer-events-none select-none lg:[zoom:0.75]',
        !bare && 'bg-canvas overflow-hidden rounded-[14px] p-3',
      )}
    >
      <ShopHero
        shop={preview}
        distanceM={null}
        following={false}
        followBusy={false}
        onFollow={() => undefined}
        onReport={() => undefined}
      />
    </div>
  );
}

/** Side panel beside the shop forms (from `lg`): "What customers see", kept in view while the form scrolls. */
export function ShopPreviewPanel({
  shop,
  draft,
  tip,
  className,
}: {
  shop: OwnerShop | null;
  draft: ShopDraft;
  tip?: ReactNode;
  className?: string;
}) {
  return (
    <aside
      aria-label="What customers see"
      className={cn('sticky top-6 hidden flex-col gap-3 lg:flex', className)}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">What customers see</h2>
        <Badge tone="primary">Live preview</Badge>
      </div>
      <HeroFrame shop={shop} draft={draft} bare />
      {tip && <p className="text-muted text-xs leading-relaxed">{tip}</p>}
    </aside>
  );
}

/** Phones and tablets: the same preview, folded away above the form until opened. */
export function ShopPreviewFold({
  shop,
  draft,
  tip,
  defaultOpen,
}: {
  shop: OwnerShop | null;
  draft: ShopDraft;
  tip?: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <Card className="lg:hidden">
      <details open={defaultOpen} className="group">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 [&::-webkit-details-marker]:hidden">
          <span className="bg-primary-soft text-primary-ink flex size-9 shrink-0 items-center justify-center rounded-full">
            <Eye className="size-4" aria-hidden />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-semibold">What customers see</span>
            <span className="text-muted text-xs">Live preview of your shop page</span>
          </span>
          <ChevronDown
            className="text-muted size-5 shrink-0 transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="flex flex-col gap-2 px-2 pb-3">
          <HeroFrame shop={shop} draft={draft} />
          {tip && <p className="text-muted px-2 text-xs leading-relaxed">{tip}</p>}
        </div>
      </details>
    </Card>
  );
}
