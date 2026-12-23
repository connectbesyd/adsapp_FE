import { imageSrcSet, type ShopCard } from '@adsapp/shared';
import { CategoryGlyph, cn, Img } from '@adsapp/ui';
import { Heart } from 'lucide-react';
import Link from 'next/link';
import { LinkPending } from '@/components/nav-pending';
import { PremiumBadge } from '@/components/premium-badge';
import { distance, haversine } from '@/lib/format';
import { fixedImageSizes } from '@/lib/image-sizes';
import { useLike } from '@/queries/actions';

/** Posts before the first row, posts between rows, and shops in one row. */
const FIRST_AFTER = 3;
const EVERY = 5;
const PER_ROW = 8;

/**
 * The Premium shops to show after the post at `index` (0-based), or null. Each row carries the
 * next shops, nearest first, so no shop comes twice; a feed shorter than FIRST_AFTER gets its
 * row after the last post.
 */
export function premiumRowAfter(
  index: number,
  postCount: number,
  shops: ShopCard[],
): ShopCard[] | null {
  const first = Math.min(FIRST_AFTER, postCount) - 1;
  const past = index - first;
  if (past < 0 || past % EVERY !== 0) return null;
  const start = (past / EVERY) * PER_ROW;
  const row = shops.slice(start, start + PER_ROW);
  return row.length ? row : null;
}

/**
 * "Top offers": Premium shops' best offers as big tiles between the feed's posts, swiped
 * sideways, straight on the page's grey (owner's picture, 23 Dec 2026).
 */
export function PremiumShopsRow({
  shops,
  origin,
}: {
  shops: ShopCard[];
  origin: { lat: number; lng: number };
}) {
  return (
    <section
      aria-label="Top offers from Premium shops"
      className="flex flex-col gap-3 py-3 max-sm:-mx-3"
    >
      <h2 className="text-ink flex items-center gap-2 px-4 text-xl font-bold sm:px-0">
        Top offers
        <PremiumBadge iconOnly />
      </h2>
      <ul className="flex snap-x scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 sm:scroll-px-0 sm:gap-4 sm:px-0">
        {shops.map(
          (s) =>
            s.topOffer && (
              <li key={s.id} className="w-52 shrink-0 snap-start sm:w-60">
                <TopOfferTile
                  shop={s}
                  offer={s.topOffer}
                  distanceM={haversine(origin, s.location)}
                />
              </li>
            ),
        )}
      </ul>
    </section>
  );
}

/** The offer's photo with the discount and a heart on it (opens the offer), the shop under it. */
function TopOfferTile({
  shop,
  offer,
  distanceM,
}: {
  shop: ShopCard;
  offer: NonNullable<ShopCard['topOffer']>;
  distanceM: number;
}) {
  const like = useLike('offers', offer.id, offer);
  return (
    <div className="relative">
      <Link href={`/s/${shop.slug}/offers/${offer.id}`} className="group flex flex-col gap-2.5">
        <LinkPending />
        <span className="bg-skeleton relative block aspect-[6/7] overflow-hidden rounded-[20px]">
          <Img
            src={offer.poster?.sizes.sm}
            srcSet={imageSrcSet(offer.poster)}
            sizes={fixedImageSizes(240)}
            alt=""
            className="size-full object-cover transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
            fallback={
              <span className="bg-primary-soft text-primary-ink flex size-full items-center justify-center">
                <CategoryGlyph icon="store" className="size-16" />
              </span>
            }
          />
          <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/55 to-transparent px-3.5 pt-14 pb-3.5 text-2xl leading-[1.15] font-extrabold text-white uppercase">
            <span className="line-clamp-2">{offer.discountLabel}</span>
          </span>
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-ink truncate text-base font-semibold">{shop.name}</span>
          <span className="truncate text-sm">
            <span className={cn('font-semibold', shop.isOpenNow ? 'text-success' : 'text-danger')}>
              {shop.isOpenNow ? 'Open' : 'Closed'}
            </span>
            <span className="text-ink"> · {distance(distanceM)}</span>
          </span>
          <span className="text-muted truncate text-sm">{shop.category?.name ?? 'Shop'}</span>
        </span>
      </Link>
      {/* Beside the link, not in it: a button can't sit inside a link. */}
      <button
        type="button"
        aria-pressed={like.liked}
        aria-label={`Like ${offer.title}`}
        onClick={like.toggle}
        className="absolute top-0 right-0 flex size-14 items-start justify-end p-3"
      >
        <Heart
          className={cn(
            'size-7 text-white drop-shadow-[0_1px_2px_rgb(0_0_0/0.6)] transition-transform',
            like.liked && 'fill-accent scale-110',
          )}
          aria-hidden
        />
      </button>
    </div>
  );
}
