import { type Category, type ShopCard } from '@adsapp/shared';
import { CategoryIcon, cn } from '@adsapp/ui';
import { Heart } from 'lucide-react';
import Link from 'next/link';
import { LinkPending } from '@/components/nav-pending';
import { PremiumBadge } from '@/components/premium-badge';
import { date, distance, haversine, shortCategoryName } from '@/lib/format';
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

/** The cards' colours, one after another (owner's picture, 27 Dec 2026). The same in dark mode. */
const PANELS = [
  'bg-[#ffc2d1] text-[#4a0a22]',
  'bg-[#dccbff] text-[#2e1065]',
  'bg-[#21356e] text-white',
];

/**
 * "Top offers": Premium shops' best offers as small tickets between the feed's posts, swiped
 * sideways, straight on the page's grey (owner's picture, 27 Dec 2026; photo tiles before).
 */
export function PremiumShopsRow({
  shops,
  origin,
  categories,
}: {
  shops: ShopCard[];
  origin: { lat: number; lng: number };
  /** For each shop's category picture. */
  categories: Category[];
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
      <ul className="flex snap-x scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 sm:scroll-px-0 sm:px-0">
        {shops.map(
          (s, i) =>
            s.topOffer && (
              <li key={s.id} className="w-44 shrink-0 snap-start sm:w-48">
                <TopOfferTicket
                  shop={s}
                  offer={s.topOffer}
                  distanceM={haversine(origin, s.location)}
                  icon={categories.find((c) => c.slug === s.category?.slug)?.icon ?? null}
                  panel={PANELS[i % PANELS.length]!}
                />
              </li>
            ),
        )}
      </ul>
    </section>
  );
}

/** The discount, the offer's title and a heart on a coloured panel; when it ends and the shop on the ticket under it. */
function TopOfferTicket({
  shop,
  offer,
  distanceM,
  icon,
  panel,
}: {
  shop: ShopCard;
  offer: NonNullable<ShopCard['topOffer']>;
  distanceM: number;
  icon: string | null;
  panel: string;
}) {
  const like = useLike('offers', offer.id, offer);
  return (
    <div className="relative">
      <Link
        href={`/s/${shop.slug}/offers/${offer.id}`}
        className="group bg-surface block overflow-hidden rounded-[18px]"
      >
        <LinkPending />
        <span className={cn('flex h-42 flex-col p-3', panel)}>
          {/* pr-9: clear of the heart. shrink-0: two full lines of each still fit above the picture. */}
          <span className="line-clamp-2 shrink-0 pr-9 text-xl leading-[1.1] font-extrabold text-balance uppercase">
            {offer.discountLabel}
          </span>
          <span className="mt-1 line-clamp-2 shrink-0 text-xs leading-snug font-medium">{offer.title}</span>
          <span className="relative mt-auto flex self-end">
            <span
              aria-hidden
              className="absolute inset-x-0 -bottom-0.5 h-2.5 rounded-[50%] bg-black/15"
            />
            <CategoryIcon
              plain
              icon={icon}
              slug={shop.category?.slug ?? 'shop'}
              className="relative size-15 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
              iconClassName="size-12"
            />
          </span>
        </span>
        <span className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
          <span className={cn('font-bold', shop.isOpenNow ? 'text-success' : 'text-danger')}>
            {shop.isOpenNow ? 'Open' : 'Closed'}
          </span>
          {offer.validTo && (
            <span className="text-muted truncate">Ends {date(offer.validTo, false)}</span>
          )}
        </span>
        {/* The tear line; its notches are the page's grey, so they look cut out. */}
        <span aria-hidden className="border-line relative mx-3 block border-t-2 border-dashed">
          <span className="bg-canvas absolute -top-[9px] -left-5 size-4 rounded-full" />
          <span className="bg-canvas absolute -top-[9px] -right-5 size-4 rounded-full" />
        </span>
        <span className="flex min-w-0 flex-col px-3 pt-2.5 pb-3">
          <span className="text-ink truncate text-sm font-semibold">{shop.name}</span>
          <span className="text-muted flex min-w-0 text-xs">
            <span className="truncate">{shortCategoryName(shop.category?.name ?? 'Shop')}</span>
            <span className="shrink-0 whitespace-pre"> · {distance(distanceM)}</span>
          </span>
        </span>
      </Link>
      {/* Beside the link, not in it: a button can't sit inside a link. */}
      <button
        type="button"
        aria-pressed={like.liked}
        aria-label={`Like ${offer.title}`}
        onClick={like.toggle}
        className="absolute top-0 right-0 flex size-12 items-start justify-end p-2"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-white">
          <Heart
            className={cn(
              'text-accent-strong size-[18px] transition-transform',
              like.liked && 'scale-110 fill-current',
            )}
            aria-hidden
          />
        </span>
      </button>
    </div>
  );
}
