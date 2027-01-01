'use client';

import { type ShopCard, imageSrcSet } from '@adsapp/shared';
import { Avatar, Card, cn } from '@adsapp/ui';
import Link from 'next/link';
import { useFeedFilters } from '@/features/feed/feed-filters';
import { distance, haversine } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { usePremiumSuggestions } from '@/queries/browse';
import { CouponsRail } from './coupons-rail';
import { RailColumn } from './rail-column';

const SHOWN = 6;

/**
 * What the section is for: its title (the owner's words, with no crown or line of text by it,
 * 30 Dec 2026), and each shop's button.
 */
export const SECTIONS = {
  book: {
    title: 'Booking near you',
    action: 'Book',
    label: (name: string) => `Book a token at ${name}`,
    href: (slug: string) => `/s/${slug}/book`,
  },
  delivery: {
    title: 'Shops with online orders',
    action: 'Order',
    label: (name: string) => `Order from ${name}`,
    href: (slug: string) => `/s/${slug}?tab=items`,
  },
} as const;

/**
 * Right column on laptops for /shops: Premium shops on Book a token and Order online, and the
 * nearest coupons on plain "Shops near you" (owner, 30 Dec 2026). Reads the filters in the
 * address, so it needs a Suspense boundary.
 */
export function ShopsRail() {
  const [filters] = useFeedFilters();
  return filters.appointments || filters.delivery ? <PremiumRail /> : <CouponsRail />;
}

/**
 * Beside Book a token and Order online only (owner, 29 Dec 2026): the nearest Premium shops that
 * take tokens, or that deliver. No column at all when there is nothing to suggest, so the page
 * stays centred.
 */
export function PremiumRail() {
  const [filters] = useFeedFilters();
  const { location, radiusKm } = useBrowseLocation();
  // The same order as the page itself (ShopsView): with both on, it is Book a token.
  const kind = filters.appointments ? 'book' : filters.delivery ? 'delivery' : null;
  const shops = usePremiumSuggestions(kind && location, radiusKm, kind);

  if (!kind || !location) return null;
  if (shops.isPending)
    return (
      <RailColumn>
        <Card className="bg-skeleton h-72 animate-pulse" />
      </RailColumn>
    );
  if (!shops.data?.length) return null;

  const section = SECTIONS[kind];
  return (
    <RailColumn>
      <Card className="p-[18px]">
        <h2 className="mb-2 text-base font-semibold">{section.title}</h2>
        <ul className="flex flex-col">
          {shops.data.slice(0, SHOWN).map((shop) => (
            <SuggestedShop
              key={shop.id}
              shop={shop}
              distanceM={haversine(location, shop.location)}
              section={section}
            />
          ))}
        </ul>
      </Card>
    </RailColumn>
  );
}

export function SuggestedShop({
  shop,
  distanceM,
  section,
}: {
  shop: ShopCard;
  distanceM: number;
  section: (typeof SECTIONS)[keyof typeof SECTIONS];
}) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <Link href={`/s/${shop.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar
          src={shop.logo?.sizes.sm}
          srcSet={imageSrcSet(shop.logo)}
          name={shop.name}
          size="md"
          className={shop.logo ? 'ring-line/60' : 'ring-0'}
        />
        <span className="flex min-w-0 flex-col">
          <span className="line-clamp-2 font-semibold break-words">{shop.name}</span>
          <span className="text-muted truncate text-xs">{shop.category?.name ?? 'Shop'}</span>
          {/* With the open state, not the category: a long category would cut the distance off. */}
          <span className="text-muted text-xs">
            <span className={cn('font-semibold', shop.isOpenNow ? 'text-success' : 'text-danger')}>
              {shop.isOpenNow ? 'Open now' : 'Closed now'}
            </span>{' '}
            · {distance(distanceM)}
          </span>
        </span>
      </Link>
      <Link
        href={section.href(shop.slug)}
        aria-label={section.label(shop.name)}
        className="bg-primary-soft text-primary-ink hover:bg-primary-soft-hover rounded-control flex min-h-10 shrink-0 items-center px-3.5 text-sm font-semibold"
      >
        {section.action}
      </Link>
    </li>
  );
}
