'use client';

import { CREATOR_PAYOUTS, type CreatorsDue, recordPayoutSchema, type RecordPayoutInput } from '@adsapp/shared';
import { addDays, Button, DateField, Field, Input, Sheet, Textarea, todayIso } from '@adsapp/ui';
import { Hash, IndianRupee } from 'lucide-react';
import { Controller, type FieldErrors, type Resolver, useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { applyServerError } from '@/lib/forms';
import { rupees } from '@/lib/format';

export type DueCreator = CreatorsDue['items'][number];
export const creatorName = (c: { name: string | null; channelHandle?: string | null }) => c.name ?? c.channelHandle ?? 'Creator';

/** After the bank transfer: how much, which day, which bank reference. Super admin only. */
export function PayoutSheet({ due, onClose, onRecord }: { due: DueCreator | null; onClose: () => void; onRecord: (input: RecordPayoutInput) => Promise<unknown> }) {
  return (
    <Sheet open={due !== null} onClose={onClose} title={due ? `Payment to ${creatorName(due.creator)}` : 'Payment'} description="Make the bank transfer first, then write it down here. The creator is told.">
      {due && <PayoutForm key={due.creator.id} due={due} onDone={onClose} onRecord={onRecord} />}
    </Sheet>
  );
}

interface PayoutValues {
  /** Typed in ₹. */
  amount: string;
  paidOn: string;
  reference: string;
  note: string;
}

/** What is sent: ₹ → paise. An empty or odd amount becomes NaN, which the API's schema refuses. */
export const payoutInput = (creatorId: string, v: PayoutValues): RecordPayoutInput => ({ ...v, creatorId, amount: v.amount.trim() ? Math.round(Number(v.amount) * 100) : Number.NaN });

/** The API's own schema on what will be sent, its errors on the typed fields. */
const resolverFor =
  (creatorId: string): Resolver<PayoutValues> =>
  (values) => {
    const r = recordPayoutSchema.safeParse(payoutInput(creatorId, values));
    if (r.success) return { values, errors: {} };
    const errors: FieldErrors<PayoutValues> = {};
    for (const i of r.error.issues) {
      const field = i.path[0] as keyof PayoutValues;
      errors[field] ??= { type: 'validate', message: field === 'amount' ? 'Enter the amount you sent' : i.message };
    }
    return { values: {}, errors };
  };

function PayoutForm({ due, onDone, onRecord }: { due: DueCreator; onDone: () => void; onRecord: (input: RecordPayoutInput) => Promise<unknown> }) {
  const today = todayIso();
  const form = useForm<PayoutValues>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: resolverFor(due.creator.id),
    defaultValues: { amount: String(due.due / 100), paidOn: today, reference: '', note: '' },
  });
  const { register, control, handleSubmit, formState } = form;
  const { errors } = formState;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) =>
        void handleSubmit(async (v) => {
          try {
            await onRecord(payoutInput(due.creator.id, v));
            onDone();
          } catch (err) {
            applyServerError(form, err);
          }
        })(e)
      }
    >
      <Field label="Amount sent (₹)" required hint={`${rupees(due.due)} is due. Send less if you pay the rest later.`} error={errors.amount?.message}>
        {(p) => <Input icon={<IndianRupee />} {...p} type="number" inputMode="decimal" min={1} step={0.01} {...register('amount')} />}
      </Field>
      <Field label="Day of the transfer" required error={errors.paidOn?.message}>
        {(p) => (
          <Controller
            control={control}
            name="paidOn"
            render={({ field }) => <DateField {...p} value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={addDays(today, -CREATOR_PAYOUTS.MAX_AGE_DAYS)} max={today} />}
          />
        )}
      </Field>
      <Field label="Bank reference (UTR)" required hint="From the bank’s app or statement. The creator sees it too." error={errors.reference?.message}>
        {(p) => <Input icon={<Hash />} {...p} autoComplete="off" autoCapitalize="characters" maxLength={60} {...register('reference')} />}
      </Field>
      <Field label="Note" optional hint="Only the team sees it. No bank account numbers here." error={errors.note?.message}>
        {(p) => <Textarea {...p} rows={2} maxLength={300} {...register('note')} />}
      </Field>
      <FormError errors={errors} />
      <Button type="submit" size="lg" loading={formState.isSubmitting}>
        Write it down
      </Button>
    </form>
  );
}
