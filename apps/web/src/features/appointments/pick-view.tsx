'use client';

import { type AppointmentAvailability, imageSrcSet } from '@adsapp/shared';
import { Card, CardHeader, cn, EmptyState, ErrorState, Img, Skeleton } from '@adsapp/ui';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { CalendarX2 } from '@/components/solid-icons';
import { nextFree, queueLabel } from './customer-views';

type Queue = AppointmentAvailability['queues'][number];

/** Two across on phones, three from `sm`. */
const GRID = 'grid grid-cols-2 gap-2 sm:grid-cols-3';

/**
 * Who to book at this shop: the doctor's or service's photo, small and round (owner, 31 Dec 2026;
 * big posters before), then the name, the line under it and the next free day. A tap opens its
 * own page with the days and times.
 */
export function PickView({
  slug,
  data,
  state,
  onRetry,
}: {
  slug: string;
  data: AppointmentAvailability | undefined;
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
}) {
  const title = !data ? '' : data.patientDetails ? 'Choose a doctor' : 'Choose who to book with';
  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      <PageHeader
        title="Book a token"
        subtitle={data?.shop.name}
        // Opened from a link: Home (owner, 30 Dec 2026), not the shop's page.
        back={{ href: '/', label: 'Back' }}
      />
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        {state === 'loading' ? (
          <>
            <Skeleton className="h-6 w-44" />
            <div className={GRID}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col items-center gap-2.5 p-3">
                  <Skeleton className="size-24 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          </>
        ) : state === 'error' || !data ? (
          <ErrorState onRetry={onRetry} />
        ) : (
          <>
            <CardHeader title={title} />
            <ul className={GRID}>
              {data.queues.map((q) => (
                <li key={q.id}>
                  <Person q={q} name={queueLabel(q, data.shop.name) ?? data.shop.name} slug={slug} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </div>
  );
}

function Person({ q, name, slug }: { q: Queue; name: string; slug: string }) {
  return (
    <Link
      href={`/s/${slug}/book/${q.id}`}
      className="rounded-card hover:bg-subtle flex h-full flex-col items-center gap-2.5 p-3 text-center transition-colors"
    >
      <span className="bg-primary-soft size-24 shrink-0 overflow-hidden rounded-full">
        <Img
          src={q.photo?.sizes.sm}
          srcSet={imageSrcSet(q.photo)}
          sizes="96px"
          alt=""
          className={cn('size-full object-cover object-top', !q.bookable && 'opacity-60 grayscale')}
          fallback={<Initials name={name} className="text-3xl" />}
        />
      </span>
      <span className="flex w-full min-w-0 flex-col gap-0.5">
        <span className="text-ink line-clamp-2 text-[15px] leading-5 font-bold break-words">
          {name}
        </span>
        {q.subtitle && <span className="text-muted line-clamp-2 text-xs">{q.subtitle}</span>}
        <span
          className={cn(
            'mt-0.5 inline-flex max-w-full items-center justify-center gap-1.5 text-xs font-semibold',
            q.bookable ? 'text-success' : 'text-muted',
          )}
        >
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />
          <span className="truncate">{nextFree(q)}</span>
        </span>
      </span>
    </Link>
  );
}

/** A doctor or service without a photo: the initials on the theme's blue tint. */
export function Initials({ name, className }: { name: string; className?: string }) {
  const letters = name
    .replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden
      className={cn(
        'text-primary-ink flex size-full items-center justify-center font-extrabold',
        className,
      )}
    >
      {letters || '?'}
    </span>
  );
}

/** Bookings are closed (off, no sessions, no package): the same words on both pages. */
export function NotOpen({ shop }: { shop: string }) {
  return (
    <Card>
      <EmptyState
        icon={<CalendarX2 className="size-6" aria-hidden />}
        title={`${shop} isn't taking bookings right now`}
        body="Check back later, or contact the shop."
      />
    </Card>
  );
}
