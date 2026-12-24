'use client';

import { type FollowingList, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, EmptyState, Switch } from '@adsapp/ui';
import { Heart } from '@/components/solid-icons';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { date } from '@/lib/format';

type FollowedShop = FollowingList['shops'][number];

/** Shops I follow (U-12): mute or unfollow. Paused shops stay but can't be opened. */
export function FollowingView({
  shops,
  onMute,
  onUnfollow,
  busyId,
}: {
  shops: FollowedShop[];
  onMute: (shop: FollowedShop, muted: boolean) => void;
  onUnfollow: (shop: FollowedShop) => void;
  busyId: string | null;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Shops I follow"
        subtitle="You hear about their new offers first."
        back={{ href: '/profile', label: 'Back to profile' }}
      />
      {shops.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Heart className="size-6" />}
            title="You don't follow any shops yet"
            body="Tap Follow on a shop page to get its new offers."
            action={
              <Link href="/shops" className="text-primary-ink font-semibold hover:underline">
                Explore shops
              </Link>
            }
          />
        </Card>
      ) : (
        <Card className="divide-line flex flex-col divide-y">
          {shops.map((s) => (
            <div
              key={s.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-[18px]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar src={s.logo?.sizes.sm} srcSet={imageSrcSet(s.logo)} name={s.name} />
                <div className="min-w-0">
                  {s.isLive ? (
                    <Link
                      href={`/s/${s.slug}`}
                      className="line-clamp-2 font-semibold break-words hover:underline"
                    >
                      {s.name}
                    </Link>
                  ) : (
                    <p className="text-muted flex items-center gap-2 font-semibold">
                      {s.name} <Badge tone="warning">Not available now</Badge>
                    </p>
                  )}
                  <p className="text-muted text-sm">Following since {date(s.followedAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-44">
                  <Switch
                    label="Offer alerts"
                    checked={!s.muted}
                    disabled={busyId === s.id}
                    onChange={(on) => onMute(s, !on)}
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busyId === s.id}
                  onClick={() => onUnfollow(s)}
                >
                  Unfollow
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
