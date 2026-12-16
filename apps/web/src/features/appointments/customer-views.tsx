'use client';

import {
  type AppointmentAvailability,
  type AppointmentStatus,
  bookAppointmentSchema,
  type CustomerAppointment,
  type PublicAppointmentSession,
} from '@adsapp/shared';
import { Badge, type BadgeTone, Button, Card, cn, EmptyState, ErrorState, Field, Input, PrefixInput, Sheet, Skeleton } from '@adsapp/ui';
import { CalendarClock, CalendarX2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { clock, time } from '@/lib/format';

/** "Fri 19 Dec" for an India calendar date (YYYY-MM-DD). */
export function dayLabel(d: string, withWeekday = true): string {
  return new Date(`${d}T00:00:00+05:30`).toLocaleDateString('en-IN', {
    weekday: withWeekday ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

/** "9:45–10:30 AM": the window customers see, never the exact time. */
export function windowLabel(w: { from: string; to: string }): string {
  const a = time(w.from);
  const b = time(w.to);
  const [aT, aP] = a.split(' ');
  const [bT, bP] = b.split(' ');
  return aP === bP ? `${aT}–${bT} ${bP}` : `${a}–${b}`;
}

/**
 * The queue's name (a doctor, chair, counter) when it says more than the
 * shop's own name; null for the "Main" queue every shop started with.
 */
export function queueLabel(q: { name: string }, shopName: string): string | null {
  return q.name === 'Main' || q.name === shopName ? null : q.name;
}

export const STATUS: Record<AppointmentStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Waiting for the shop', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  completed: { label: 'Done', tone: 'neutral' },
  no_show: { label: 'Missed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  rejected: { label: 'Not accepted', tone: 'danger' },
};

function sessionNote(s: PublicAppointmentSession): string {
  switch (s.state) {
    case 'open':
      return `${s.tokensLeft} ${s.tokensLeft === 1 ? 'token' : 'tokens'} left`;
    case 'full':
      return 'Full, try the next session';
    case 'closed':
      return 'Closed this day';
    case 'over':
      return 'Over';
  }
}

interface BookValues {
  name: string;
  phone: string;
}

/**
 * Book a token (U-35, U-36): days from the server, sessions with tokens left,
 * then name and phone. Everything (full, closed, limits) is decided by the
 * server; this screen only shows its answers.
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
  const [picked, setPicked] = useState<PublicAppointmentSession | null>(null);
  // The profile (name, phone) can arrive after the first render, e.g. when a
  // guest logs in from the token sheet: fill what the customer hasn't typed,
  // and keep the sheet open (remounting the view used to close it).
  const form = useForm<BookValues>({ defaultValues: defaults, values: defaults, resetOptions: { keepDirtyValues: true } });
  const { register, handleSubmit, formState, setError, reset } = form;

  const submit = handleSubmit(async (v) => {
    if (!picked || !data) return;
    const r = bookAppointmentSchema.safeParse({ shopId: data.shop.id, queueId: data.queueId, date: data.date, sessionStart: picked.start, ...v });
    if (!r.success) {
      for (const i of r.error.issues) {
        const f = String(i.path[0]);
        if (f === 'name' || f === 'phone') setError(f, { message: i.message });
      }
      return;
    }
    try {
      await onBook(picked, v, () => setPicked(null));
    } catch (e) {
      applyServerError(form, e, {
        SESSION_FULL: 'That session just filled up. Pick another.',
        OWN_SHOP_APPOINTMENT: "You can't book at your own shop.",
      });
    }
  });

  const title = data ? `Book a token at ${data.shop.name}` : 'Book a token';
  const queue = data?.queues.find((q) => q.id === data.queueId);
  const named = queue && data ? queueLabel(queue, data.shop.name) : null;
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title={title} subtitle={data?.openTill ? `Bookings open till ${dayLabel(data.openTill)}` : undefined} back={{ href: `/s/${slug}`, label: 'Back to the shop' }} />
      {booked && <BookedCard a={booked} />}
      {state === 'loading' ? (
        <Skeleton className="h-64" />
      ) : state === 'error' || !data ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : !data.open ? (
        <Card>
          <EmptyState icon={<CalendarX2 className="size-6" aria-hidden />} title={`${data.shop.name} isn't taking bookings right now`} body="Check back later, or contact the shop." />
        </Card>
      ) : (
        <>
          {data.queues.length > 1 && <QueuePicker queues={data.queues} value={data.queueId} onChange={onQueue} />}
          <Card className="p-3 sm:p-4">
            <div role="radiogroup" aria-label="Day" className="scrollbar-none flex gap-2 overflow-x-auto">
              {data.days.map((d) => {
                const on = d.date === data.date;
                return (
                  <button
                    key={d.date}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => onDate(d.date)}
                    className={cn(
                      'flex min-h-14 min-w-16 shrink-0 flex-col items-center justify-center rounded-control border px-3 text-sm font-semibold',
                      on ? 'border-primary bg-primary-soft text-primary-ink' : 'border-line hover:bg-subtle',
                      !d.bookable && !on && 'text-muted',
                    )}
                  >
                    <span>{dayLabel(d.date).split(' ')[0]}</span>
                    <span className="font-normal">{dayLabel(d.date, false)}</span>
                  </button>
                );
              })}
            </div>
          </Card>
          {data.sessions.length === 0 ? (
            <Card>
              <EmptyState icon={<CalendarClock className="size-6" aria-hidden />} title="No sessions this day" body="Pick another day." />
            </Card>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {data.sessions.map((s) => (
                <li key={s.start}>
                  <Card className="flex items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-semibold">
                        {clock(s.start)} – {clock(s.end)}
                      </p>
                      <p className={cn('text-sm', s.state === 'open' ? 'text-success' : 'text-muted')}>{sessionNote(s)}</p>
                    </div>
                    <Button
                      disabled={s.state !== 'open'}
                      onClick={() => {
                        reset(defaults);
                        setPicked(s);
                      }}
                    >
                      Book
                    </Button>
                  </Card>
                </li>
              ))}
            </ul>
          )}
          <p className="text-muted text-sm">You get a token number and a time window to come in. The shop calls tokens in order.</p>
        </>
      )}

      <Sheet open={!!picked} onClose={() => setPicked(null)} title="Your token" description={picked && data ? `${named ? `${named} · ` : ''}${dayLabel(data.date)} · ${clock(picked.start)} – ${clock(picked.end)}` : undefined} dismissible={!formState.isSubmitting}>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Who is coming" required error={formState.errors.name?.message}>
            {(p) => <Input {...p} autoComplete="name" maxLength={60} {...register('name')} />}
          </Field>
          <Field label="Phone" required hint="The shop may call this number." error={formState.errors.phone?.message}>
            {(p) => <PrefixInput {...p} prefix="+91" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} {...register('phone')} />}
          </Field>
          <FormError errors={formState.errors} />
          <Button type="submit" size="lg" block loading={formState.isSubmitting}>
            Get my token
          </Button>
        </form>
      </Sheet>
    </div>
  );
}

/** Doctors, chairs or counters to book with; dimmed when none of their days has a token left. */
function QueuePicker({ queues, value, onChange }: { queues: AppointmentAvailability['queues']; value: string | null; onChange: (id: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Book with" className="scrollbar-none flex gap-2 overflow-x-auto">
      {queues.map((q) => {
        const on = q.id === value;
        return (
          <button
            key={q.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(q.id)}
            className={cn(
              'rounded-control flex min-h-14 max-w-56 shrink-0 flex-col items-start justify-center border px-3 py-2 text-left',
              on ? 'border-primary bg-primary-soft text-primary-ink' : 'border-line bg-surface hover:bg-subtle',
              !q.bookable && !on && 'text-muted',
            )}
          >
            <span className="line-clamp-2 break-words font-semibold">{q.name}</span>
            <span className={cn('truncate text-sm', on ? 'text-primary-ink' : 'text-muted')}>{q.bookable ? (q.subtitle ?? 'Tokens available') : 'No tokens left'}</span>
          </button>
        );
      })}
    </div>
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
      {queueLabel(a.queue, a.shop.name) && <p className="text-muted text-sm">With {queueLabel(a.queue, a.shop.name)}</p>}
      <Badge tone={STATUS[a.status].tone}>{a.status === 'pending' ? 'Waiting for the shop to approve' : STATUS[a.status].label}</Badge>
      <Link href={`/appointments/${a.id}`} className="text-primary-ink font-semibold hover:underline">
        See this booking
      </Link>
    </Card>
  );
}
