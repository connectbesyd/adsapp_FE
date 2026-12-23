'use client';

import { isApiError } from '@adsapp/api';
import { APPOINTMENT_LIMITS, type ShopAppointmentSession } from '@adsapp/shared';
import { Button, ConfirmDialog, DateField, Field, Input, Notice, PrefixInput, Sheet, Textarea } from '@adsapp/ui';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { dayLabel } from '@/features/appointments/customer-views';
import { applyServerError } from '@/lib/forms';
import { clock } from '@/lib/format';
import { User } from '@/components/solid-icons';

/** "2026-12-10" ± days, as India calendar dates. */
export function shiftDate(d: string, days: number): string {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + days);
  return t.toISOString().slice(0, 10);
}

/** A reason the customer sees: reject, cancel, close a session or days. */
export function ReasonSheet({
  title,
  note,
  confirm,
  rangeFrom,
  onClose,
  onSubmit,
}: {
  title: string;
  note: string;
  confirm: string;
  /** Closing whole days: also ask for an optional last day (a doctor's leave), from this day. */
  rangeFrom?: string;
  onClose: () => void;
  onSubmit: (reason: string, toDate?: string) => Promise<void>;
}) {
  const form = useForm<{ reason: string; toDate: string }>({ mode: 'onBlur', reValidateMode: 'onBlur', defaultValues: { reason: '', toDate: '' } });
  const maxDate = rangeFrom ? shiftDate(rangeFrom, APPOINTMENT_LIMITS.CLOSE_RANGE_MAX_DAYS - 1) : undefined;
  return (
    <Sheet open onClose={onClose} title={title} description={note} size="sm" dismissible={!form.formState.isSubmitting}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async (v) => {
          if (v.reason.trim().length < 3) {
            form.setError('reason', { message: 'Tell the customer why (at least 3 letters)' });
            return;
          }
          if (rangeFrom && v.toDate && (v.toDate < rangeFrom || v.toDate > maxDate!)) {
            form.setError('toDate', { message: `Pick a day from ${dayLabel(rangeFrom)} to ${dayLabel(maxDate!)}` });
            return;
          }
          try {
            await onSubmit(v.reason.trim(), rangeFrom && v.toDate && v.toDate !== rangeFrom ? v.toDate : undefined);
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <Field label="Reason" required error={form.formState.errors.reason?.message}>
          {(p) => <Textarea {...p} rows={2} maxLength={200} {...form.register('reason')} />}
        </Field>
        {rangeFrom && (
          <Field label="Closed until" optional hint={`For leave: the last day closed, at most ${APPOINTMENT_LIMITS.CLOSE_RANGE_MAX_DAYS} days.`} error={form.formState.errors.toDate?.message}>
            {(p) => <Controller control={form.control} name="toDate" render={({ field }) => <DateField {...p} {...field} clearable placeholder="Only this day" min={rangeFrom} max={maxDate} />} />}
          </Field>
        )}
        <FormError errors={form.formState.errors} />
        <Button type="submit" variant="danger" size="lg" block loading={form.formState.isSubmitting}>
          {confirm}
        </Button>
      </form>
    </Sheet>
  );
}

export function WalkInSheet({
  session,
  date,
  queueName,
  onClose,
  onSubmit,
}: {
  session: ShopAppointmentSession;
  date: string;
  /** Set when the shop has more than one queue. */
  queueName?: string;
  onClose: () => void;
  onSubmit: (v: { name: string; phone?: string; extra: boolean }) => Promise<void>;
}) {
  const form = useForm<{ name: string; phone: string }>({ mode: 'onBlur', reValidateMode: 'onBlur', defaultValues: { name: '', phone: '' } });
  const [askExtra, setAskExtra] = useState<{ name: string; phone?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(v: { name: string; phone?: string }, extra: boolean) {
    try {
      await onSubmit({ ...v, extra });
      toast.success(`${v.name} added`);
      onClose();
    } catch (e) {
      if (isApiError(e, 'SESSION_FULL') && e.detail<boolean>('canAddExtra')) {
        setAskExtra(v);
        return;
      }
      setAskExtra(null);
      applyServerError(form, e);
    }
  }

  return (
    <>
      <Sheet open={!askExtra} onClose={onClose} title="Add a walk-in" description={`${queueName ? `${queueName} · ` : ''}${dayLabel(date)} · ${clock(session.start)} – ${clock(session.end)}`} size="sm" dismissible={!form.formState.isSubmitting}>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit(async (v) => {
            if (v.name.trim().length < 2) {
              form.setError('name', { message: 'Enter the name' });
              return;
            }
            await send({ name: v.name.trim(), phone: v.phone.trim() || undefined }, false);
          })}
        >
          <Field label="Name" required error={form.formState.errors.name?.message}>
            {(p) => <Input icon={<User />} {...p} maxLength={60} {...form.register('name')} />}
          </Field>
          <Field label="Phone" optional error={form.formState.errors.phone?.message}>
            {(p) => <PrefixInput {...p} prefix="+91" type="tel" inputMode="numeric" maxLength={14} {...form.register('phone')} />}
          </Field>
          <Notice tone="info">Walk-ins are confirmed at once.</Notice>
          <FormError errors={form.formState.errors} />
          <Button type="submit" size="lg" block loading={form.formState.isSubmitting}>
            Give a token
          </Button>
        </form>
      </Sheet>
      <ConfirmDialog
        open={!!askExtra}
        onClose={onClose}
        title="All tokens are taken"
        body="Give an extra token (E1, E2…) after the session's last token?"
        confirmLabel="Give extra token"
        loading={busy}
        onConfirm={() => {
          if (!askExtra) return;
          setBusy(true);
          void send(askExtra, true).finally(() => setBusy(false));
        }}
      />
    </>
  );
}
