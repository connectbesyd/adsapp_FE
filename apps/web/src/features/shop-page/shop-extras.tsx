'use client';

import { imageSrcSet, type PublicShop } from '@adsapp/shared';
import { Card, CardHeader, cn } from '@adsapp/ui';
import { ChevronRight } from 'lucide-react';
import { CalendarClock, CalendarDays } from '@/components/solid-icons';
import Link from 'next/link';
import { When } from '@/components/when';
import { eventWhen } from '@/features/events/event-views';
import { ShortPlayer } from '@/features/videos/video-views';
import { useShopVideos } from '@/queries/community';
import { FULL_WIDTH_ON_PHONE } from '@/components/feed-post';

/**
 * The shop page's extras: "Book a token" when the server says the shop takes
 * bookings (`takesAppointments`), its tagged live events (U-30) and its videos
 * (S-20). Each part hides itself when there is nothing to show.
 */
export function ShopExtras({ shop }: { shop: PublicShop }) {
  const videos = useShopVideos(shop.slug);
  const vids = videos.data?.items ?? [];
  return (
    <>
      {shop.takesAppointments && (
        <Link href={`/s/${shop.slug}/book`} className="block">
          <Card
            className={cn(
              'hover:bg-subtle flex items-center gap-3 p-4 sm:p-[18px]',
              FULL_WIDTH_ON_PHONE,
            )}
          >
            <span className="bg-primary-soft text-primary-ink flex size-10 shrink-0 items-center justify-center rounded-full">
              <CalendarClock className="size-5" aria-hidden />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">Book a token</span>
              <span className="text-muted text-sm">
                Get a token number and a time window to come in.
              </span>
            </span>
            <ChevronRight className="text-muted size-5" aria-hidden />
          </Card>
        </Link>
      )}
      {/* On laptops the events sit in the side column (ShopRail). */}
      {shop.events.length > 0 && (
        <Card className={cn('flex flex-col gap-3 p-4 sm:p-[18px] xl:hidden', FULL_WIDTH_ON_PHONE)}>
          <CardHeader title="Events here" />
          <ul className="-mx-1 flex scrollbar-none gap-3 overflow-x-auto px-1">
            {shop.events.map((e) => (
              <li key={e.id} className="w-56 shrink-0">
                <Link href={`/events/${e.id}`} className="flex flex-col gap-2">
                  <div className="bg-subtle aspect-[4/5] overflow-hidden rounded-[10px]">
                    {e.poster ? (
                      // eslint-disable-next-line @next/next/no-img-element -- CDN image
                      <img
                        src={e.poster.sizes.sm}
                        srcSet={imageSrcSet(e.poster)}
                        sizes="224px"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover"
                      />
                    ) : (
                      <CalendarDays className="text-muted m-auto mt-16 size-10" aria-hidden />
                    )}
                  </div>
                  <span className="line-clamp-2 font-semibold">{e.title}</span>
                  <span className="text-muted text-sm">
                    <When>{eventWhen(e.startsAt, e.endsAt)}</When>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {vids.length > 0 && (
        <Card className={cn('flex flex-col gap-3 p-4 sm:p-[18px]', FULL_WIDTH_ON_PHONE)}>
          <CardHeader title="Videos" />
          <ul className="-mx-1 flex scrollbar-none gap-3 overflow-x-auto px-1">
            {vids.map((v) => (
              <li key={v.id} className="flex w-44 shrink-0 flex-col gap-2">
                <ShortPlayer
                  youtubeId={v.youtubeId}
                  title={v.title}
                  thumbnailUrl={v.thumbnailUrl}
                />
                <span className="line-clamp-2 text-sm font-medium">{v.caption || v.title}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
