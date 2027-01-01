'use client';

import { imageSrcSet } from '@adsapp/shared';
import { Avatar } from '@adsapp/ui';
import Link from 'next/link';
import { SeeAll } from '@/components/see-all';
import { distance } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { useShopList } from '@/queries/browse';

/**
 * "Find what you love" at the bottom of the shop page, on every screen (the
 * laptop side column there is about the shop only): other shops nearby.
 */
export function NearbyShops({ excludeId }: { excludeId: string }) {
  const { location, radiusKm } = useBrowseLocation();
  const list = useShopList(location, radiusKm, {});
  const shops = (list.data?.pages[0]?.items ?? []).filter((s) => s.id !== excludeId).slice(0, 10);
  if (!location || shops.length === 0) return null;

  return (
    <section aria-labelledby="nearby-shops" className="flex flex-col gap-3">
      <h2 id="nearby-shops" className="text-base font-semibold">
        Find what you love
      </h2>
      {/* Phones: swipes to the screen's edges. From `sm` up: exactly as wide as the posts above. */}
      <ul className="-mx-3 flex snap-x scroll-px-3 scrollbar-none gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:scroll-px-0 sm:px-0">
        {shops.map((shop) => (
          <li key={shop.id} className="w-36 shrink-0 snap-start">
            <Link
              href={`/s/${shop.slug}`}
              className="bg-surface hover:bg-subtle rounded-card flex h-full flex-col items-center gap-2 p-3 text-center"
            >
              <Avatar
                src={shop.logo?.sizes.sm}
                srcSet={imageSrcSet(shop.logo)}
                name={shop.name}
                size="lg"
              />
              <span className="line-clamp-2 text-sm leading-snug font-semibold break-words">
                {shop.name}
              </span>
              <span className="text-muted line-clamp-1 text-xs">
                {shop.category?.name ?? 'Shop'} · {distance(shop.distanceM)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <SeeAll href="/shops" what="shops near you" className="-mt-2" />
    </section>
  );
}
