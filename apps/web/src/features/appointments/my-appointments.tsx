'use client';

import type { CustomerAppointment } from '@adsapp/shared';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Sheet,
  Skeleton,
  Tabs,
  Textarea,
} from '@adsapp/ui';
import { CalendarClock, MessageCircle, Ticket } from '@/components/solid-icons';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { clock, date } from '@/lib/format';
import { dayLabel, queueLabel, STATUS, windowLabel } from './customer-views';

/** My appointments (U-37): upcoming and past, paged. */
export function MyAppointmentsView({
  when,
  onWhen,
  items,
  state,
  onRetry,
  hasMore,
  loadingMore,
  onLoadMore,
}: {
  when: 'upcoming' | 'past';
  onWhen: (w: 'upcoming' | 'past') => void;
  items: CustomerAppointment[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Appointments"
        subtitle="Your tokens at clinics, salons and more."
        actions={
          <Link
            href="/shops?appointments=true"
            className="rounded-control bg-primary hover:bg-primary-hover inline-flex h-11 items-center gap-2 px-4 text-sm font-semibold text-white"
          >
            <CalendarClock className="size-4" aria-hidden /> Book a token
          </Link>
        }
      />
      <Card className="px-4 pt-1 sm:px-[18px]">
        <Tabs<'upcoming' | 'past'>
          label="Appointments"
          value={when}
          onChange={onWhen}
          className="border-none"
          items={[
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'past', label: 'Past' },
          ]}
        />
      </Card>
      {state === 'loading' ? (
        <Skeleton className="h-32" />
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Ticket className="size-6" aria-hidden />}
            title={when === 'upcoming' ? 'No upcoming tokens' : 'No past tokens'}
            body={when === 'upcoming' ? 'Find a shop near you that takes bookings.' : undefined}
            action={
              when === 'upcoming' ? (
                <Link
                  href="/shops?appointments=true"
                  className="text-primary-ink font-semibold hover:underline"
                >
                  Shops taking bookings nearby
                </Link>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((a) => (
            <li key={a.id}>
              <Link href={`/appointments/${a.id}`} className="block">
                <Card className="hover:bg-subtle flex items-center gap-4 p-4">
                  <span className="bg-primary-soft text-primary-ink flex size-14 shrink-0 items-center justify-center rounded-full text-lg font-bold">
                    {a.token}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-semibold break-words">
                      {a.shop.name}
                      {queueLabel(a.queue, a.shop.name) && (
                        <span className="text-muted font-normal">
                          {' '}
                          · {queueLabel(a.queue, a.shop.name)}
                        </span>
                      )}
                    </p>
                    <p className="text-muted text-sm">
                      {dayLabel(a.date)} · {windowLabel(a.window)}
                    </p>
                  </div>
                  <Badge tone={STATUS[a.status].tone}>{STATUS[a.status].label}</Badge>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {hasMore && (
        <Button variant="outline" size="lg" loading={loadingMore} onClick={onLoadMore}>
          Show more
        </Button>
      )}
    </div>
  );
}

/** One booking (the notification target): token, window, status, cancel while allowed. */
export function AppointmentView({
  a,
  onCancel,
}: {
  a: CustomerAppointment;
  onCancel: (reason: string | undefined) => Promise<void>;
}) {
  const [cancelling, setCancelling] = useState(false);
  const form = useForm<{ reason: string }>({ mode: 'onBlur', reValidateMode: 'onBlur', defaultValues: { reason: '' } });
  const s = STATUS[a.status];
  const by =
    a.cancelledBy === 'shop'
      ? 'by the shop'
      : a.cancelledBy === 'customer'
        ? 'by you'
        : a.cancelledBy === 'system'
          ? 'by Adsapp'
          : '';
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title={a.shop.name}
        subtitle={[queueLabel(a.queue, a.shop.name), dayLabel(a.date)].filter(Boolean).join(' · ')}
        back={{ href: '/appointments', label: 'All appointments' }}
      />
      <Card className="flex flex-col items-center gap-2 p-6 text-center">
        <p className="text-muted text-sm">Token</p>
        <p className="text-6xl font-bold tracking-tight">{a.token}</p>
        <Badge tone={s.tone}>{s.label}</Badge>
        {(a.status === 'pending' || a.status === 'confirmed') && (
          <p className="mt-2 text-base font-semibold">Come between {windowLabel(a.window)}</p>
        )}
        <p className="text-muted text-sm">
          Session {clock(a.session.start)} – {clock(a.session.end)} · booked{' '}
          {date(a.createdAt, false)}
        </p>
        {a.queue.subtitle && queueLabel(a.queue, a.shop.name) && (
          <p className="text-muted text-sm">{a.queue.subtitle}</p>
        )}
        <p className="text-muted text-sm">For {a.name}</p>
        {a.reason && (a.status === 'cancelled' || a.status === 'rejected') && (
          <p className="text-danger text-sm">
            {a.status === 'cancelled' ? `Cancelled ${by}` : 'Not accepted'}: {a.reason}
          </p>
        )}
      </Card>
      <div className="flex flex-wrap gap-3">
        <Link
          href={`/s/${a.shop.slug}`}
          className="rounded-control border-line hover:bg-subtle inline-flex h-11 items-center border px-4 font-semibold"
        >
          Open the shop
        </Link>
        {a.shop.whatsapp && (
          <a
            href={`https://wa.me/${a.shop.whatsapp.replace(/\D/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-control border-line hover:bg-subtle inline-flex h-11 items-center gap-2 border px-4 font-semibold"
          >
            <MessageCircle className="size-4" aria-hidden /> WhatsApp the shop
          </a>
        )}
        {a.canCancel && (
          <Button variant="danger-soft" onClick={() => setCancelling(true)}>
            Cancel booking
          </Button>
        )}
      </div>
      <Sheet
        open={cancelling}
        onClose={() => setCancelling(false)}
        title="Cancel this token?"
        description="The shop is told and the token goes to someone else."
        size="sm"
        dismissible={!form.formState.isSubmitting}
      >
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit(async (v) => {
            try {
              await onCancel(v.reason.trim() || undefined);
              setCancelling(false);
            } catch (e) {
              applyServerError(form, e, {
                APPOINTMENT_STATE_INVALID: 'This booking can no longer be cancelled.',
              });
            }
          })}
        >
          <Field label="Reason" optional error={form.formState.errors.reason?.message}>
            {(p) => <Textarea {...p} rows={2} maxLength={200} {...form.register('reason')} />}
          </Field>
          <FormError errors={form.formState.errors} />
          <Button
            type="submit"
            variant="danger"
            size="lg"
            block
            loading={form.formState.isSubmitting}
          >
            Cancel booking
          </Button>
        </form>
      </Sheet>
    </div>
  );
}
