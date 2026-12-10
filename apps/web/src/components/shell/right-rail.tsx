'use client';

import { type ShopCard } from '@adsapp/shared';
import { Avatar, Card, IconButton } from '@adsapp/ui';
import { Plus, UserCheck } from 'lucide-react';
import Link from 'next/link';
import { distance } from '@/lib/format';

/**
 * Right column on laptops (prototype "Find What You Love"): nearby shops to
 * follow. "Events near you" joins it once the events API exists (PRD §7).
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
  return (
    <Card className="p-[18px]">
      <h2 className="mb-3 text-lg font-semibold">Find what you love</h2>
      {shops.length === 0 ? (
        <p className="py-4 text-sm text-muted">Set your location to see shops near you.</p>
      ) : (
        <ul className="flex flex-col">
          {shops.slice(0, 5).map((shop) => {
            const isFollowing = following.has(shop.id);
            return (
              <li key={shop.id} className="flex items-center gap-3 py-2.5">
                <Link href={`/s/${shop.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar src={shop.logo?.sizes.sm} name={shop.name} size="md" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold">{shop.name}</span>
                    <span className="truncate text-sm text-muted">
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
                  {isFollowing ? <UserCheck className="size-5" /> : <Plus className="size-5" />}
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}
      <Link
        href="/shops"
        className="mt-4 flex h-12 items-center justify-center rounded-control bg-primary-soft font-semibold text-primary-ink hover:bg-[#d9e2ff]"
      >
        Discover more
      </Link>
    </Card>
  );
}
