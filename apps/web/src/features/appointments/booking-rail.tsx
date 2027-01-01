'use client';

import { type AppointmentAvailability, imageSrcSet } from '@adsapp/shared';
import { Card, cn, Img } from '@adsapp/ui';
import Link from 'next/link';
import { SECTIONS, SuggestedShop } from '@/components/shell/premium-rail';
import { RailColumn } from '@/components/shell/rail-column';
import { haversine } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { replacesPage } from '@/lib/nav-history';
import { useNearbyBookings } from '@/queries/browse';
import { useAvailability } from '@/queries/community';
import { nextFree, queueLabel } from './customer-views';
import { Initials } from './pick-view';

type Queue = AppointmentAvailability['queues'][number];

const SHOWN = 6;

/**
 * Right column on laptops for a shop's booking pages (owner, 30 Dec 2026). Beside one doctor's
 * page: the shop's other doctors, chairs or services, each with its next free day. Beside the
 * photo tiles, or when there is no other: other shops near you to book at. No column when there
 * is nothing to show, so the page stays centred.
 */
export function BookingRail({ slug, queueId }: { slug: string; queueId: string | null }) {
  return queueId ? <Others slug={slug} queueId={queueId} /> : <NearbyBookings slug={slug} />;
}

function NearbyBookings({ slug }: { slug: string }) {
  const { location, radiusKm } = useBrowseLocation();
  const nearby = useNearbyBookings(location, radiusKm);
  const shops = nearby.data?.filter((s) => s.slug !== slug).slice(0, SHOWN) ?? [];
  if (!location || shops.length === 0) return null;
  return (
    <RailColumn>
      <Card className="p-[18px]">
        <h2 className="mb-2 text-base font-semibold">Book a token near you</h2>
        <ul className="flex flex-col">
          {shops.map((shop) => (
            <SuggestedShop
              key={shop.id}
              shop={shop}
              distanceM={haversine(location, shop.location)}
              section={SECTIONS.book}
            />
          ))}
        </ul>
      </Card>
    </RailColumn>
  );
}

function Others({ slug, queueId }: { slug: string; queueId: string }) {
  // The same request as the page's own first one, so nothing extra is asked for.
  const { data, isPending } = useAvailability(slug, null, queueId);

  if (isPending)
    return (
      <RailColumn>
        <Card className="bg-skeleton h-72 animate-pulse" />
      </RailColumn>
    );
  // A doctor who is gone falls back to the shop's first one: leave out the one on the page.
  const shown = data?.queues.some((q) => q.id === queueId) ? queueId : data?.queueId;
  const others = data?.queues.filter((q) => q.id !== shown) ?? [];
  if (!data || others.length === 0) return <NearbyBookings slug={slug} />;

  return (
    <RailColumn>
      <Card className="p-[18px]">
        <h2 className="text-base font-semibold">
          {data.patientDetails ? 'Other doctors' : 'Others you can book'}
        </h2>
        <p className="text-muted mb-2 text-xs">{data.shop.name}</p>
        <ul className="-mx-2 flex flex-col">
          {others.map((q) => (
            <li key={q.id}>
              <Other q={q} name={queueLabel(q, data.shop.name) ?? data.shop.name} slug={slug} />
            </li>
          ))}
        </ul>
      </Card>
    </RailColumn>
  );
}

/** `replace`, so Back still goes to the photo tiles, not through every doctor looked at. */
function Other({ q, name, slug }: { q: Queue; name: string; slug: string }) {
  return (
    <Link
      href={`/s/${slug}/book/${q.id}`}
      replace
      onNavigate={replacesPage}
      className="hover:bg-subtle rounded-control flex items-center gap-3 p-2 transition-colors"
    >
      <span className="bg-primary-soft size-16 shrink-0 overflow-hidden rounded-xl">
        <Img
          src={q.photo?.sizes.sm}
          srcSet={imageSrcSet(q.photo)}
          sizes="64px"
          alt=""
          className={cn('size-full object-cover object-top', !q.bookable && 'opacity-60 grayscale')}
          fallback={<Initials name={name} className="text-xl" />}
        />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="line-clamp-2 font-semibold break-words">{name}</span>
        {q.subtitle && <span className="text-muted truncate text-xs">{q.subtitle}</span>}
        <span className={cn('text-xs font-semibold', q.bookable ? 'text-success' : 'text-muted')}>
          {nextFree(q)}
        </span>
      </span>
    </Link>
  );
}
