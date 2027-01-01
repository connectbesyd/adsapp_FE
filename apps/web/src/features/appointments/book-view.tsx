'use client';

import {
  type AppointmentAvailability,
  type CustomerAppointment,
  imageSrcSet,
  type PublicAppointmentSession,
} from '@adsapp/shared';
import {
  Badge,
  Button,
  Card,
  cn,
  EmptyState,
  ErrorState,
  Img,
  Sheet,
  Skeleton,
  StickyActionBar,
  TimeSlots,
} from '@adsapp/ui';
import { Info } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { PhotoPage } from '@/components/photo-page';
import { ShareButton } from '@/components/share-button';
import { CalendarClock, CalendarDays, Clock3 } from '@/components/solid-icons';
import { clock } from '@/lib/format';
import { PAGE_WIDE } from '@/lib/image-sizes';
import { BookSheet, type BookValues } from './book-sheet';
import { dayLabel, nextFree, queueLabel, STATUS, windowLabel } from './customer-views';
import { DayStrip } from './day-strip';
import { NotOpen } from './pick-view';

const IST = 'Asia/Kolkata';
const at = (d: string) => new Date(`${d}T00:00:00+05:30`);
const fmt = (d: string, o: Intl.DateTimeFormatOptions) =>
  at(d).toLocaleDateString('en-IN', { ...o, timeZone: IST });
const todayIso = () => new Date().toLocaleDateString('en-CA', { timeZone: IST });

/** "Today, 20 Dec" or "Tue, 22 Dec" for the bar and the sheet. */
function shortDay(d: string): string {
  const day = fmt(d, { day: 'numeric', month: 'short' });
  return d === todayIso() ? `Today, ${day}` : `${fmt(d, { weekday: 'short' })}, ${day}`;
}

function sessionNote(s: PublicAppointmentSession): string {
  switch (s.state) {
    case 'open':
      return `${s.tokensLeft} ${s.tokensLeft === 1 ? 'token' : 'tokens'} left`;
    case 'full':
      return 'Full';
    case 'closed':
      return 'Closed this day';
    case 'over':
      return 'Over';
  }
}

type Queue = AppointmentAvailability['queues'][number];

/**
 * One doctor's, chair's or service's booking page (U-35, U-36), to the owner's picture of
 * 30 Dec 2026 in Adsapp's own colours: the photo across the top with the name and a small dim
 * button that opens the description as a card, a white sheet with the day and the time that
 * slides up over the photo as the page scrolls, then a bar with "Book token" that opens the
 * details sheet. Everything (full, closed, limits) is decided by the server; this screen only
 * shows its answers.
 */
export function BookView({
  slug,
  queueId,
  data,
  state,
  onRetry,
  onDate,
  defaults,
  onBook,
  booked,
  onBookAnother,
}: {
  slug: string;
  /** The one picked on the tiles; null when the shop has only one. */
  queueId: string | null;
  data: AppointmentAvailability | undefined;
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  onDate: (d: string) => void;
  defaults: { name: string; phone: string };
  /** Resolves when booked; throws the server's error otherwise. Needs a login (the caller asks). */
  onBook: (session: PublicAppointmentSession, v: BookValues, done: () => void) => Promise<void>;
  booked: CustomerAppointment | null;
  onBookAnother: () => void;
}) {
  const [pickedStart, setPickedStart] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [sending, setSending] = useState(false);
  const [about, setAbout] = useState(false);

  if (state === 'loading') return <LoadingPage />;
  const queue =
    data?.queues.find((q) => q.id === queueId) ?? data?.queues.find((q) => q.id === data.queueId);
  if (state === 'error' || !data || !data.open || !queue) {
    return (
      <div className="flex flex-col gap-2 sm:gap-4">
        <PageHeader
          title="Book a token"
          subtitle={data?.shop.name}
          back={{ href: '/', label: 'Back' }}
        />
        {state === 'error' || !data ? (
          <Card>
            <ErrorState onRetry={onRetry} />
          </Card>
        ) : (
          <NotOpen shop={data.shop.name} />
        )}
      </div>
    );
  }

  const clinic = data.patientDetails;
  const named = queueLabel(queue, data.shop.name);
  const name = named ?? data.shop.name;
  // Opened from the tiles, the page has this one's photo and name before its own days are here.
  const arriving = data.queueId !== queue.id;
  const sessions = arriving ? [] : data.sessions;
  // The one tapped while it's still open, else the first open one of the day.
  const picked =
    sessions.find((s) => s.start === pickedStart && s.state === 'open') ??
    sessions.find((s) => s.state === 'open') ??
    null;
  const when = picked
    ? `${shortDay(data.date)} · ${clock(picked.start)} – ${clock(picked.end)}`
    : null;

  const several = data.queues.length > 1;
  // Without a photo of its own: the shop's cover, else the theme's blue.
  const photo = queue.photo ?? data.shop.cover;

  return (
    <>
      <PhotoPage
        label={`Book a token with ${name}`}
        title={name}
        fallback={several ? `/s/${slug}/book` : '/'}
        actions={(round) => (
          <ShareButton
            title={name}
            text={`Book a token with ${name}${name === data.shop.name ? '' : ` at ${data.shop.name}`}`}
            path={several ? `/s/${slug}/book/${queue.id}` : `/s/${slug}/book`}
            className={round}
          />
        )}
        photo={
          <Hero
            photo={photo}
            shop={data.shop.name}
            queue={queue}
            name={name}
            onAbout={() => setAbout(true)}
          />
        }
        photoClassName={cn(HERO, photo ? 'bg-skeleton' : 'bg-primary-hover')}
        // As tall as HERO. With the token shown there is nothing to scroll to.
        photoHeight={booked ? null : '87.5vw'}
        footer={
          !booked && (
            <StickyActionBar className="items-center">
              <div className="flex min-w-0 flex-1 flex-col">
                {picked ? (
                  <>
                    <p className="text-ink truncate font-semibold">{name}</p>
                    <p className="text-muted truncate text-sm">{when}</p>
                  </>
                ) : (
                  <p className="text-muted text-sm">
                    {arriving
                      ? 'Loading times…'
                      : 'No time left to book this day. Pick another day.'}
                  </p>
                )}
              </div>
              <Button size="lg" disabled={!picked} onClick={() => setSheet(true)}>
                Book token
              </Button>
            </StickyActionBar>
          )
        }
      >
        {booked ? (
          <Booked a={booked} onAnother={onBookAnother} />
        ) : (
          <>
            <Section
              icon={<CalendarDays />}
              title="Choose a day"
              aside={!arriving && fmt(data.date, { month: 'long', year: 'numeric' })}
            >
              {arriving ? (
                <Skeleton className="h-16" />
              ) : (
                <DayStrip
                  className="-mx-4 px-4"
                  days={data.days.map((d) => ({ date: d.date, muted: !d.bookable }))}
                  value={data.date}
                  onChange={onDate}
                />
              )}
              {queue.openTill && (
                <p className="text-muted text-xs">Booking open till {dayLabel(queue.openTill)}</p>
              )}
            </Section>

            <Section
              icon={<Clock3 />}
              title="Choose a time"
              aside={!arriving && shortDay(data.date)}
            >
              {arriving ? (
                <Skeleton className="h-12" />
              ) : sessions.length === 0 ? (
                <EmptyState
                  icon={<CalendarClock className="size-6" aria-hidden />}
                  title="No sessions this day"
                  body="Pick another day."
                />
              ) : (
                <TimeSlots
                  aria-label="Time"
                  // Smaller time buttons, three to a row (22 Dec 2026); two when a time like
                  // "9:30 AM – 12:30 PM" would be cut off.
                  columns={sessions.some((s) => shortRange(s.start, s.end).length > 15) ? 2 : 3}
                  size="sm"
                  legend={
                    sessions.some((s) => s.state !== 'open')
                      ? 'Struck out = full or closed'
                      : undefined
                  }
                  value={picked?.start ?? null}
                  onChange={setPickedStart}
                  options={sessions.map((s) => ({
                    value: s.start,
                    label: shortRange(s.start, s.end),
                    sub: sessionNote(s),
                    disabled: s.state !== 'open',
                    ariaLabel: `${clock(s.start)} to ${clock(s.end)}, ${sessionNote(s)}`,
                  }))}
                />
              )}
            </Section>

            <p className="text-muted mx-auto max-w-sm text-center text-xs text-balance">
              You get a token number and a time window to come in. The {clinic ? 'clinic' : 'shop'}{' '}
              calls tokens in order.
            </p>
          </>
        )}
      </PhotoPage>

      <AboutCard
        open={about}
        onClose={() => setAbout(false)}
        queue={queue}
        name={name}
        shop={data.shop.name}
      />
      <BookSheet
        open={sheet && !!picked}
        onClose={() => setSheet(false)}
        clinic={clinic}
        context={[named, when].filter(Boolean).join(' · ')}
        defaults={defaults}
        dismissible={!sending}
        onSubmit={async (v) => {
          if (!picked) return;
          setSending(true);
          try {
            await onBook(picked, v, () => setSheet(false));
          } finally {
            setSending(false);
          }
        }}
      />
    </>
  );
}

const HERO = 'relative aspect-[8/7] w-full shrink-0 overflow-hidden sm:aspect-[16/9]';

/**
 * The photo with the name over its foot. It stays put while the white part slides up over it,
 * drifting and fading a little on the way (PhotoPage; `hero-*`, globals.css).
 */
function Hero({
  photo,
  shop,
  queue,
  name,
  onAbout,
}: {
  photo: Queue['photo'];
  shop: string;
  queue: Queue;
  name: string;
  onAbout: () => void;
}) {
  return (
    <>
      <div className="hero-photo absolute inset-0">
        {photo ? (
          <Img
            key={photo.key}
            src={photo.url}
            srcSet={imageSrcSet(photo)}
            sizes={PAGE_WIDE}
            // The first thing on the page: load it at once.
            fetchPriority="high"
            loading="eager"
            alt=""
            // People's photos are mostly upright: keep the face, not the middle of the coat.
            className="size-full object-cover object-[50%_20%]"
            fallback={<span className="bg-primary-hover block size-full" />}
          />
        ) : (
          <CalendarClock
            aria-hidden
            className="absolute top-[14%] left-1/2 size-24 -translate-x-1/2 text-white/20 sm:size-32"
          />
        )}
      </div>
      {/* Dark at the foot so white text reads on any photo. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 via-45% to-transparent"
      />
      <div className="hero-text absolute inset-x-0 bottom-0 flex flex-col items-start px-4 pb-9 text-white sm:px-5">
        <span className="bg-primary mb-2 inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold">
          {nextFree(queue)}
        </span>
        <h1 className="line-clamp-2 text-2xl leading-7 font-extrabold break-words sm:text-3xl sm:leading-9">
          {name}
        </h1>
        {name !== shop && <p className="line-clamp-1 text-sm text-white/85">{shop}</p>}
        {(queue.subtitle || queue.description) && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={onAbout}
            // `after`: a finger-sized target around a small button.
            className="relative mt-2.5 inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-white/20 bg-black/35 pr-2.5 pl-3 text-[13px] font-medium text-white/90 backdrop-blur-sm transition-colors after:absolute after:-inset-x-1 after:-inset-y-1.5 hover:bg-black/55"
          >
            <span className="truncate">{queue.subtitle ?? 'About'}</span>
            <Info className="size-3.5 shrink-0 opacity-80" aria-hidden />
          </button>
        )}
      </div>
    </>
  );
}

/** About the doctor or service, in the shop's own words: a card over the page. */
function AboutCard({
  open,
  onClose,
  queue,
  name,
  shop,
}: {
  open: boolean;
  onClose: () => void;
  queue: Queue;
  name: string;
  shop: string;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      variant="dialog"
      size="sm"
      title={name}
      description={[queue.subtitle, name !== shop && shop].filter(Boolean).join(' · ')}
      icon={
        queue.photo && (
          <Img
            src={queue.photo.sizes.sm}
            alt=""
            className="size-11 rounded-[12px] object-cover object-top"
          />
        )
      }
    >
      {queue.description && (
        <p className="text-ink text-[15px] leading-6 break-words whitespace-pre-line">
          {queue.description}
        </p>
      )}
    </Sheet>
  );
}

function LoadingPage() {
  return (
    <div className="flex flex-col max-sm:-mt-3">
      <section
        data-page-header=""
        aria-busy="true"
        aria-label="Loading"
        className="bg-surface sm:rounded-card max-sm:-mx-3 sm:overflow-hidden"
      >
        <Skeleton className={cn(HERO, 'rounded-none')} />
        <div className="bg-surface relative -mt-5 flex flex-col gap-4 rounded-t-[20px] px-4 py-5 sm:px-5">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-16" />
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-12" />
        </div>
      </section>
    </div>
  );
}

/** "9 – 9:30 AM": AM/PM written once when both ends share it, so three times fit in a row. */
function shortRange(start: string, end: string): string {
  const a = clock(start);
  const b = clock(end);
  const tail = a.slice(-3); // " AM" or " PM" ("midnight" never matches)
  return /^ [AP]M$/.test(tail) && b.endsWith(tail) ? `${a.slice(0, -3)} – ${b}` : `${a} – ${b}`;
}

/** An icon, "Choose a day" and a small line on the right, over what is chosen. */
function Section({
  icon,
  title,
  aside,
  children,
}: {
  icon: ReactNode;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span aria-hidden className="text-primary [&_svg]:size-5">
          {icon}
        </span>
        <h2 className="text-ink flex-1 text-base font-bold">{title}</h2>
        {aside && <span className="text-muted text-sm">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Booked({ a, onAnother }: { a: CustomerAppointment; onAnother: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center" role="status">
      <p className="text-muted text-sm">Your token</p>
      <p className="text-primary-ink text-6xl font-extrabold tracking-tight">{a.token}</p>
      <p className="text-base font-semibold">
        Come between {windowLabel(a.window)} on {dayLabel(a.date)}
      </p>
      <Badge tone={STATUS[a.status].tone}>
        {a.status === 'pending' ? 'Waiting for the shop to approve' : STATUS[a.status].label}
      </Badge>
      <div className="mt-3 grid w-full grid-cols-2 gap-3">
        <Button variant="outline" size="lg" onClick={onAnother}>
          Book another
        </Button>
        <Link
          href={`/appointments/${a.id}`}
          className="rounded-control bg-primary hover:bg-primary-hover inline-flex h-12 items-center justify-center px-4 text-base font-semibold text-white transition-colors"
        >
          See this booking
        </Link>
      </div>
    </div>
  );
}
