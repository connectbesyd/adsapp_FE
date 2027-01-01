'use client';

import { type FeedItem, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, cn } from '@adsapp/ui';
import { Check } from 'lucide-react';
import { Clock, MapPin, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { CouponArt } from '@/features/coupons/coupon-art';
import { minBillNote } from '@/features/coupons/min-bill';
import { orderItemsLink } from '@/features/shop-page/item-link';
import { useLike, useSave } from '@/queries/actions';
import { PLAIN_ACTION, POST_ACTIONS, POST_CARD, POST_PHOTO, POST_ROW } from './feed-post';
import { FollowChip } from './follow-chip';
import { LikeButton } from './like-button';
import { SaveButton } from './save-button';
import { offerPhotos, PhotoFrame } from './photo-frame';
import { PhotoViewer } from './photo-viewer';
import { PostMenu } from './post-menu';
import { ago, distance, endsIn } from '@/lib/format';
import { LinkPending, PendingBar } from './nav-pending';
import { PremiumBadge } from './premium-badge';
import { ShareButton } from './share-button';
import { When } from './when';

/** What a post draws: a feed item, or an offer of the shop page with its shop. */
export type OfferPost = Pick<FeedItem, 'offer' | 'coupon' | 'liked' | 'saved'> & {
  shop: Pick<FeedItem['shop'], 'id' | 'slug' | 'name' | 'logo'>;
  /** Only in lists of many shops: a post without `ownShop: false` has no Follow button. */
  following?: FeedItem['following'];
  ownShop?: FeedItem['ownShop'];
};

/**
 * Offer card (U-05): 1–3 photos in the shape the owner picked, swiped (S-08), share at the top
 * right (and the "⋯" menu with Report), and an action row under the photo with the heart and like count
 * (U-29; double-tap the photo to like too), the bookmark (U-39) and "Get coupon" (UX P1-2);
 * "+ Follow" for the shop next to the menu (U-12). Tapping the photo or the title opens the
 * offer page when it has a coupon; a plain poster only opens the photo full screen (21 Dec
 * 2026; the title too since 22 Dec). A post linked to items opens its photo with "Order item"
 * under it, which goes to the shop's items at that item (22 Dec 2026). A Premium shop's crown
 * sits after its name (22 Dec 2026).
 * A coupon-only post has no photos: the app draws its coupon card instead.
 * On phones it reads like a social feed post (feed-post.ts).
 * The shop page lists its offers with the same card (27 Dec 2026), minus what its header already
 * says: no link to the shop, distance or Follow.
 */
export function OfferCard<T extends OfferPost>({
  item,
  distanceM,
  onShopPage,
  onGetCoupon,
  claiming,
  claimed,
  priority,
}: {
  item: T;
  /** The first card in a feed: its poster is the page's largest paint, so it loads first (UX P2-8). */
  priority?: boolean;
  /** Exact distance worked out on the device. */
  distanceM?: number;
  /** On the shop's own page. */
  onShopPage?: boolean;
  onGetCoupon?: (item: T) => void;
  claiming?: boolean;
  /** The customer already has this coupon: a link to the wallet instead of "Get coupon". */
  claimed?: boolean;
}) {
  const { offer, coupon, shop } = item;
  const href = `/s/${shop.slug}/offers/${offer.id}`;
  const photos = offerPhotos(offer);
  const router = useRouter();
  const [opening, startOpening] = useTransition();
  const like = useLike('offers', offer.id, { liked: item.liked, likeCount: offer.likeCount });
  const save = useSave('offers', offer.id, item.saved);
  const [viewing, setViewing] = useState<number | null>(null);
  const order = orderItemsLink(shop.slug, offer.items);
  // Linked to items: the photo with "Order item" (22 Dec 2026). Otherwise with a coupon a tap
  // opens the offer page; a plain poster just opens the photo (21 Dec 2026).
  const opensPage = !!coupon && !order;
  // The condition of its coupon, unless the title already says it (30 Dec 2026).
  const minBill = coupon && minBillNote(offer.minBill, offer.title);
  const open = (i: number) => {
    if (opensPage || photos.length === 0) startOpening(() => router.push(href));
    else setViewing(i);
  };

  const poster = (
    <>
      <Avatar
        src={shop.logo?.sizes.sm}
        srcSet={imageSrcSet(shop.logo)}
        name={shop.name}
        size="md"
      />
      <div className="min-w-0">
        <p className="text-ink flex min-w-0 items-center gap-1 text-sm font-semibold">
          <span className="line-clamp-1 break-words">{shop.name}</span>
          {offer.premium && <PremiumBadge iconOnly />}
        </p>
        <p className="text-muted flex flex-wrap items-center text-xs">
          {distanceM !== undefined && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <MapPin className="size-3.5" aria-hidden />
              {distance(distanceM)}
            </span>
          )}
          {offer.publishedAt && (
            <span
              className={cn(
                'whitespace-nowrap',
                distanceM !== undefined && "before:mx-1 before:content-['·']",
              )}
            >
              <When>{ago(offer.publishedAt)}</When>
            </span>
          )}
        </p>
      </div>
    </>
  );

  return (
    <article aria-label={`${offer.discountLabel}: ${offer.title}`}>
      {opening && <PendingBar />}
      <Card className={POST_CARD}>
        <header className={cn('flex items-center gap-3', POST_ROW)}>
          {onShopPage ? (
            <div className={POST_SHOP}>{poster}</div>
          ) : (
            <Link href={`/s/${shop.slug}`} className={POST_SHOP}>
              <LinkPending />
              {poster}
            </Link>
          )}
          {item.ownShop === false && (
            <FollowChip shopId={shop.id} shopName={shop.name} following={item.following ?? null} />
          )}
          <PostMenu target={{ type: 'offer', id: offer.id }} what="offer" />
        </header>

        <Link
          href={href}
          onClick={(e) => {
            if (offer.kind === 'coupon' || opensPage) return;
            e.preventDefault();
            open(0);
          }}
          className={cn('flex flex-col gap-3.5', POST_ROW)}
        >
          <LinkPending />
          {/* Discount and title on one line, the end date under them (27 Dec 2026). Up to three
              title lines, as the badge leaves it less width. */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start gap-2">
              <Badge tone="solid">{offer.discountLabel}</Badge>
              <h3 className="text-ink line-clamp-3 min-w-0 pt-0.5 text-sm leading-snug break-words">
                {offer.title}
              </h3>
            </div>
            <span className="text-muted inline-flex items-center gap-1 text-xs">
              <Clock className="size-3.5" aria-hidden />
              <When>{endsIn(offer.validTo)}</When>
              {minBill && <span>· {minBill}</span>}
            </span>
          </div>
        </Link>
        {offer.kind === 'coupon' ? (
          <Link href={href} tabIndex={-1} className={POST_ROW}>
            <LinkPending />
            <CouponArt
              design={offer.couponDesign}
              discountLabel={offer.discountLabel}
              title={offer.title}
              shopName={shop.name}
            />
          </Link>
        ) : (
          <PhotoFrame
            photos={photos}
            shape={offer.photoShape}
            alt={offer.title}
            onTap={open}
            onDoubleTap={like.like}
            priority={priority}
            className={POST_PHOTO}
          />
        )}
        {viewing !== null && (
          <PhotoViewer
            photos={photos}
            start={viewing}
            alt={offer.title}
            link={order}
            onClose={() => setViewing(null)}
          />
        )}

        {/* All the card's buttons sit here: like, save, share, then a coupon's "Get coupon". */}
        <footer className={POST_ACTIONS}>
          <div className="flex shrink-0 items-center gap-1">
            <LikeButton
              liked={like.liked}
              likeCount={like.likeCount}
              onToggle={like.toggle}
              variant="round"
              className={PLAIN_ACTION}
            />
            {offer.kind === 'offer' && (
              <SaveButton
                what="offer"
                saved={save.saved}
                onToggle={save.toggle}
                variant="round"
                className={PLAIN_ACTION}
              />
            )}
            <ShareButton
              title={offer.title}
              text={`${offer.discountLabel} at ${shop.name} on Adsapp`}
              path={href}
              className={PLAIN_ACTION}
            />
          </div>
          {coupon && (
            <div className="ml-auto flex min-w-0 items-center gap-2 pr-2 sm:gap-2.5 sm:pr-0">
              <p className="text-primary-ink flex items-center gap-1.5 text-sm whitespace-nowrap">
                <TicketPercent className="hidden size-4 sm:block" aria-hidden />
                <span>
                  <span className="sr-only">Coupon · </span>
                  {coupon.remaining} left
                </span>
              </p>
              {claimed ? (
                <Link
                  href="/wallet"
                  className="bg-success-soft text-success inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold whitespace-nowrap pointer-coarse:h-11"
                >
                  <Check className="size-4" aria-hidden /> In your wallet
                </Link>
              ) : (
                <Button size="sm" loading={claiming} onClick={() => onGetCoupon?.(item)}>
                  Get coupon
                </Button>
              )}
            </div>
          )}
        </footer>
      </Card>
    </article>
  );
}

/** The shop's logo and name at the top of a post. */
const POST_SHOP = 'flex min-w-0 flex-1 items-center gap-3';

export function OfferCardSkeleton() {
  return (
    <Card className={POST_CARD}>
      <div className={cn('flex items-center gap-3', POST_ROW)}>
        <div className="bg-skeleton size-12 animate-pulse rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="bg-skeleton h-4 w-1/3 animate-pulse rounded" />
          <div className="bg-skeleton h-3 w-1/4 animate-pulse rounded" />
        </div>
      </div>
      <div className={POST_ROW}>
        <div className="bg-skeleton h-4 w-3/4 animate-pulse rounded" />
      </div>
      {/* PhotoFrame's usual frame (Tall): 4:5 across the card, at most 416 × 520 px, centred;
          across the whole screen on phones. */}
      <div
        className={`rounded-card bg-skeleton mx-auto aspect-[4/5] w-full max-w-[416px] animate-pulse ${POST_PHOTO}`}
      />
    </Card>
  );
}
