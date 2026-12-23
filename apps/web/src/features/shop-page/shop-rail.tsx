'use client';

import { type PublicShop } from '@adsapp/shared';
import { Badge, Card, cn } from '@adsapp/ui';
import { ChevronRight, Navigation } from 'lucide-react';
import { CalendarClock, CalendarDays, MapPin, MessageCircle, Phone } from '@/components/solid-icons';
import Link from 'next/link';
import { type ComponentType, type ReactNode, type SVGProps } from 'react';
import { When } from '@/components/when';
import { eventWhen } from '@/features/events/event-views';
import { useShopForRail } from '@/queries/browse';
import { TimingsTable } from './timings';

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

function HoursCard({ shop }: { shop: PublicShop }) {
  return (
    <Card className="flex flex-col gap-3 p-[18px]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Opening hours</h2>
        <Badge tone={shop.isOpenNow ? 'success' : 'danger'}>
          {shop.isOpenNow ? 'Open now' : 'Closed'}
        </Badge>
      </div>
      {shop.timings ? (
        <div className="-mx-3 text-sm [&_div]:py-1.5 [&_div]:text-sm">
          <TimingsTable timings={shop.timings} />
        </div>
      ) : (
        <p className="text-muted text-sm">The shop hasn&apos;t added its hours yet.</p>
      )}
    </Card>
  );
}

function AddressCard({ shop }: { shop: PublicShop }) {
  const place = shop.place
    ? [shop.place.name, shop.place.district, shop.place.pincode].filter(Boolean).join(', ')
    : shop.pincode;
  const phone = shop.landline ?? shop.whatsapp;
  const mapsUrl = shop.location
    ? `https://www.google.com/maps/dir/?api=1&destination=${shop.location.lat},${shop.location.lng}`
    : null;
  if (!shop.addressLine && !place && !phone && !mapsUrl) return null;
  return (
    <Card className="flex flex-col gap-4 p-[18px]">
      <h2 className="text-base font-semibold">Address</h2>
      {(shop.addressLine || place) && (
        <div className="flex gap-3">
          <MapPin className="text-muted mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="flex min-w-0 flex-col text-sm">
            {shop.addressLine && <span>{shop.addressLine}</span>}
            {shop.landmark && <span className="text-muted text-sm">Near {shop.landmark}</span>}
            {place && <span className="text-muted text-sm">{place}</span>}
          </div>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        {mapsUrl && (
          <Action
            href={mapsUrl}
            external
            icon={Navigation}
            label="Directions"
            tone="bg-primary-soft text-primary-ink"
          />
        )}
        {phone && (
          <Action
            href={`tel:${phone.replace(/\s/g, '')}`}
            icon={Phone}
            label="Call"
            tone="bg-subtle text-ink"
          />
        )}
        {shop.whatsapp && (
          <Action
            href={`https://wa.me/${shop.whatsapp.replace(/\D/g, '')}`}
            external
            icon={MessageCircle}
            label="WhatsApp"
            tone="bg-success-soft text-success"
          />
        )}
      </div>
    </Card>
  );
}

function Action({
  href,
  external,
  icon: Icon,
  label,
  tone,
}: {
  href: string;
  external?: boolean;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: ReactNode;
  tone: string;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={cn(
        'rounded-control flex flex-col items-center gap-1 py-2.5 text-xs font-semibold hover:opacity-90',
        tone,
      )}
    >
      <Icon className="size-5" aria-hidden />
      {label}
    </a>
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
                  <When>{eventWhen(e.startsAt, e.endsAt)}</When>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
