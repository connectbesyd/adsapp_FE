'use client';

import { type ShopCard, imageSrcSet } from '@adsapp/shared';
import { Avatar, Card, IconButton } from '@adsapp/ui';
import { Check, Plus } from 'lucide-react';
import Link from 'next/link';
import { SeeAll } from '@/components/see-all';
import { distance } from '@/lib/format';
import { useUserSession } from '@/lib/session';
import { useFollowing } from '@/queries/account';
import { useFollow } from '@/queries/actions';

/** The column with its data: who this person follows is asked for only where the column shows. */
export function NearbyRail({ shops }: { shops: ShopCard[] }) {
  const session = useUserSession();
  const { toggle } = useFollow();
  const followed = useFollowing();
  const following = new Set(
    session.status === 'authenticated' ? followed.data?.shops.map((s) => s.id) : [],
  );
  return (
    <RightRail
      shops={shops}
      following={following}
      onFollow={(shop) => toggle(shop.id, following.has(shop.id))}
    />
  );
}

/**
 * Right column on laptops (prototype "Find What You Love"): nearby shops to
 * follow. "Events near you" sits under it (events-rail.tsx).
 */
export function RightRail({
  shops,
  following,
  onFollow,
}: {
  shops: ShopCard[];
  following: Set<string>;
  onFollow: (shop: ShopCard) => void;
}) {
  // Nothing to suggest: no card, rather than a lone "See all" (UX P2-11).
  if (shops.length === 0) return null;
  return (
    <Card className="p-[18px]">
      <h2 className="mb-3 text-base font-semibold">Find what you love</h2>
      <ul className="flex flex-col">
        {shops.slice(0, 5).map((shop) => {
          const isFollowing = following.has(shop.id);
          return (
            <li key={shop.id} className="flex items-center gap-3 py-2.5">
              <Link href={`/s/${shop.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                {/* No border on initials; a very faint grey edge on a logo, so a white one still reads as a circle (owner, 30 Dec 2026). */}
                <Avatar
                  src={shop.logo?.sizes.sm}
                  srcSet={imageSrcSet(shop.logo)}
                  name={shop.name}
                  size="md"
                  className={shop.logo ? 'ring-line/60' : 'ring-0'}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="line-clamp-2 font-semibold break-words">{shop.name}</span>
                  <span className="text-muted truncate text-xs">
                    {shop.category?.name ?? 'Shop'} · {distance(shop.distanceM)}
                  </span>
                </span>
              </Link>
              <IconButton
                label={isFollowing ? `Following ${shop.name}` : `Follow ${shop.name}`}
                tone={isFollowing ? 'accent' : 'soft'}
                aria-pressed={isFollowing}
                onClick={() => onFollow(shop)}
              >
                {isFollowing ? (
                  <Check className="size-5" strokeWidth={2.5} />
                ) : (
                  <Plus className="size-5" strokeWidth={2.5} />
                )}
              </IconButton>
            </li>
          );
        })}
      </ul>
      <SeeAll href="/shops" what="shops near you" />
    </Card>
  );
}
