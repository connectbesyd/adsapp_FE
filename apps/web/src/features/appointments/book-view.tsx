'use client';

import {
  type AppointmentAvailability,
  type CustomerAppointment,
  type PublicAppointmentSession,
} from '@adsapp/shared';
import {
  Avatar,
  Badge,
  Button,
  Card,
  cn,
  EmptyState,
  ErrorState,
  Skeleton,
  StickyActionBar,
} from '@adsapp/ui';
import { CalendarClock, CalendarX2, Info } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { clock } from '@/lib/format';
import { BookSheet, type BookValues } from './book-sheet';
import { dayLabel, queueLabel, STATUS, windowLabel } from './customer-views';

const IST = 'Asia/Kolkata';
const at = (d: string) => new Date(`${d}T00:00:00+05:30`);
const fmt = (d: string, o: Intl.DateTimeFormatOptions) =>
  at(d).toLocaleDateString('en-IN', { ...o, timeZone: IST });
const todayIso = () => new Date().toLocaleDateString('en-CA', { timeZone: IST });

/** "Today, Sunday 20 Dec" or "Tuesday 22 Dec". */
function longDay(d: string): string {
  const day = fmt(d, { weekday: 'long', day: 'numeric', month: 'short' }).replace(',', '');
  return d === todayIso() ? `Today, ${day}` : day;
}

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

/**
 * Book a token (U-35, U-36), to the owner's design (21 Dec 2026): 1 · who (doctors, chairs,
 * bays; only with more than one), 2 · the day, 3 · the time, then a bar with "Book token"
 * that opens the details sheet. Shops that ask for patient details (clinics) say doctor and
 * patient. Everything (full, closed, limits) is decided by the server; this screen only shows
 * its answers.
 */
export function BookView({
  slug,
  data,
  state,
  onRetry,
  onDate,
  onQueue,
  defaults,
  onBook,
  booked,
}: {
  slug: string;
  data: AppointmentAvailability | undefined;
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  onDate: (d: string) => void;
  /** Pick another queue (doctor, chair, counter); its days and sessions load. */
  onQueue: (id: string) => void;
  defaults: { name: string; phone: string };
  /** Resolves when booked; throws the server's error otherwise. Needs a login (the caller asks). */
  onBook: (session: PublicAppointmentSession, v: BookValues, done: () => void) => Promise<void>;
  booked: CustomerAppointment | null;
}) {
  const [pickedStart, setPickedStart] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [sending, setSending] = useState(false);

  const clinic = !!data?.patientDetails;
  const queue = data?.queues.find((q) => q.id === data.queueId);
  const named = queue && data ? queueLabel(queue, data.shop.name) : null;
  const sessions = data?.sessions ?? [];
  // The one tapped while it's still open, else the first open one of the day.
  const picked =
    sessions.find((s) => s.start === pickedStart && s.state === 'open') ??
    sessions.find((s) => s.state === 'open') ??
    null;
  const when =
    picked && data
      ? `${shortDay(data.date)} · ${clock(picked.start)} – ${clock(picked.end)}`
      : null;
  let step = 0;
  const showWho = !!data && data.queues.length > 1;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Book a token"
        subtitle={
          data && (
            <>
              <span className="text-ink block">{data.shop.name}</span>
              {data.openTill && (
                <span className="block text-xs">
                  Booking open till{' '}
                  {fmt(data.openTill, { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
              )}
            </>
          )
        }
        back={{ href: `/s/${slug}`, label: 'Back to the shop' }}
      />
      {booked && <BookedCard a={booked} />}
      {state === 'loading' ? (
        <>
          <Skeleton className="h-32" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </>
      ) : state === 'error' || !data ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : !data.open ? (
        <Card>
          <EmptyState
            icon={<CalendarX2 className="size-6" aria-hidden />}
            title={`${data.shop.name} isn't taking bookings right now`}
            body="Check back later, or contact the shop."
          />
        </Card>
      ) : (
        <>
          {showWho && (
            <Section n={++step} title={clinic ? 'Choose a doctor' : 'Choose who to book with'}>
              <div
                role="radiogroup"
                aria-label={clinic ? 'Doctor' : 'Book with'}
                className="grid grid-cols-2 gap-3 sm:grid-cols-3"
              >
                {data.queues.map((q) => {
                  const on = q.id === data.queueId;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => onQueue(q.id)}
                      className={cn(
                        'rounded-card flex min-w-0 flex-col items-center gap-1 border px-3 py-4 text-center transition-colors',
                        on
                          ? 'border-primary bg-primary-soft'
                          : 'border-line bg-surface hover:bg-subtle',
                      )}
                    >
                      <Avatar name={q.name} size="lg" className="mb-1 size-14 text-lg" />
                      <span className="text-ink line-clamp-2 font-semibold break-words">
                        {q.name}
                      </span>
                      {q.subtitle && (
                        <span className="text-muted line-clamp-1 text-xs">{q.subtitle}</span>
                      )}
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 text-xs font-semibold',
                          q.bookable ? 'text-success' : 'text-muted',
                        )}
                      >
                        {q.bookable && (
                          <span className="size-1.5 rounded-full bg-current" aria-hidden />
                        )}
                        {q.bookable ? 'Available' : 'No tokens left'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Section>
          )}

          <Section n={++step} title="Choose a day">
            <div
              role="radiogroup"
              aria-label="Day"
              className="-mx-3 flex scrollbar-none gap-2 overflow-x-auto px-3 sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0"
            >
              {data.days.map((d) => {
                const on = d.date === data.date;
                return (
                  <button
                    key={d.date}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={dayLabel(d.date)}
                    onClick={() => onDate(d.date)}
                    className={cn(
                      'rounded-card flex h-16 min-w-16 shrink-0 flex-col items-center justify-center border transition-colors',
                      on
                        ? 'border-primary bg-primary text-white'
                        : 'border-line bg-surface hover:bg-subtle',
                      !d.bookable && !on && 'text-muted',
                    )}
                  >
                    <span className={cn('text-xs font-medium', !on && 'text-muted')}>
                      {d.date === todayIso() ? 'Today' : fmt(d.date, { weekday: 'short' })}
                    </span>
                    <span className="text-xl leading-tight font-bold">
                      {Number(d.date.slice(8))}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-muted text-xs">
              {fmt(data.date, { month: 'long', year: 'numeric' })}
            </p>
          </Section>

          <Section n={++step} title="Time">
            {sessions.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<CalendarClock className="size-6" aria-hidden />}
                  title="No sessions this day"
                  body="Pick another day."
                />
              </Card>
            ) : (
              <div role="radiogroup" aria-label="Time" className="flex flex-col gap-3">
                {sessions.map((s) => {
                  const on = s === picked;
                  const open = s.state === 'open';
                  return (
                    <button
                      key={s.start}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={!open}
                      onClick={() => setPickedStart(s.start)}
                      className={cn(
                        'rounded-card bg-surface flex items-center gap-3 border p-4 text-left transition-colors disabled:cursor-not-allowed',
                        on
                          ? 'border-primary'
                          : 'border-line hover:bg-subtle disabled:hover:bg-surface',
                        !open && 'opacity-60',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'flex size-5 shrink-0 items-center justify-center rounded-full border-2',
                          on ? 'border-primary' : 'border-line-strong',
                        )}
                      >
                        {on && <span className="bg-primary size-2.5 rounded-full" />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-ink text-base font-semibold">
                          {clock(s.start)} – {clock(s.end)}
                        </span>
                        <span className="text-muted text-sm">{longDay(data.date)}</span>
                      </span>
                      <Badge tone={open ? 'success' : 'neutral'} className="shrink-0">
                        {sessionNote(s)}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </Section>

          <Card className="text-muted flex items-start gap-3 p-4 text-sm">
            <Info className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
            You get a token number and a time window to come in. The {clinic
              ? 'clinic'
              : 'shop'}{' '}
            calls tokens in order.
          </Card>

          <StickyActionBar className="items-center">
            <div className="flex min-w-0 flex-1 flex-col">
              {picked ? (
                <>
                  <p className="text-ink truncate font-semibold">{named ?? data.shop.name}</p>
                  <p className="text-muted truncate text-sm">{when}</p>
                </>
              ) : (
                <p className="text-muted text-sm">
                  No time left to book this day. Pick another day.
                </p>
              )}
            </div>
            <Button size="lg" disabled={!picked} onClick={() => setSheet(true)}>
              Book token
            </Button>
          </StickyActionBar>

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
      )}
    </div>
  );
}

/** "1 · CHOOSE A DOCTOR" and what's under it. */
function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-muted text-xs font-semibold tracking-wide uppercase">
        {n} · {title}
      </h2>
      {children}
    </section>
  );
}

function BookedCard({ a }: { a: CustomerAppointment }) {
  return (
    <Card className="border-success flex flex-col items-center gap-2 border-2 p-5 text-center">
      <p className="text-muted text-sm">Your token</p>
      <p className="text-5xl font-bold tracking-tight">{a.token}</p>
      <p className="text-base font-semibold">
        Come between {windowLabel(a.window)} on {dayLabel(a.date)}
      </p>
      {queueLabel(a.queue, a.shop.name) && (
        <p className="text-muted text-sm">With {queueLabel(a.queue, a.shop.name)}</p>
      )}
      <Badge tone={STATUS[a.status].tone}>
        {a.status === 'pending' ? 'Waiting for the shop to approve' : STATUS[a.status].label}
      </Badge>
      <Link
        href={`/appointments/${a.id}`}
        className="text-primary-ink font-semibold hover:underline"
      >
        See this booking
      </Link>
    </Card>
  );
}
