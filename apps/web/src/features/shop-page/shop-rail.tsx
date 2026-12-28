'use client';

import { type PublicShop } from '@adsapp/shared';
import { Card } from '@adsapp/ui';
import { ChevronRight } from 'lucide-react';
import { CalendarClock, CalendarDays } from '@/components/solid-icons';
import Link from 'next/link';
import { dateTime } from '@/lib/format';
import { When } from '@/components/when';
import { useShopForRail } from '@/queries/browse';
import { AddressCard } from './address-card';
import { HoursCard } from './hours-card';

/**
 * Laptop side column on shop pages (/s/<slug>/…): only this shop's things —
 * hours, address and contact, token booking and its own events. Nearby
 * shops and area events stay on the other pages.
 */
export function ShopRail({ slug }: { slug: string }) {
  const { data: shop, isError } = useShopForRail(slug);
  if (isError) return null;
  if (!shop) return <Card className="bg-skeleton h-72 animate-pulse" />;
  return (
    <>
      <HoursCard shop={shop} />
      <AddressCard shop={shop} />
      {shop.takesAppointments && (
        <Link href={`/s/${shop.slug}/book`} className="block">
          <Card className="hover:bg-subtle flex items-center gap-3 p-[18px]">
            <span className="bg-primary-soft text-primary-ink flex size-10 shrink-0 items-center justify-center rounded-full">
              <CalendarClock className="size-5" aria-hidden />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">Book a token</span>
              <span className="text-muted text-sm">Get a number and a time to come in</span>
            </span>
            <ChevronRight className="text-muted size-5" aria-hidden />
          </Card>
        </Link>
      )}
      {shop.events.length > 0 && <EventsCard shop={shop} />}
    </>
  );
}

function EventsCard({ shop }: { shop: PublicShop }) {
  return (
    <Card className="flex flex-col gap-3 p-[18px]">
      <h2 className="text-base font-semibold">Events at this shop</h2>
      <ul className="flex flex-col gap-3">
        {shop.events.map((e) => (
          <li key={e.id}>
            <Link
              href={`/events/${e.id}`}
              className="rounded-control hover:bg-subtle -m-1.5 flex gap-3 p-1.5"
            >
              <div className="bg-subtle flex aspect-[3/4] w-[64px] shrink-0 items-center justify-center overflow-hidden rounded-[8px]">
                {e.poster ? (
                  // eslint-disable-next-line @next/next/no-img-element -- CDN image
                  <img src={e.poster.sizes.sm} alt="" className="size-full object-cover" />
                ) : (
                  <CalendarDays className="text-muted size-6" aria-hidden />
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <span className="line-clamp-2 leading-snug font-semibold">{e.title}</span>
                <span className="text-muted text-sm">
                  <When>{dateTime(e.startsAt)}</When>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
