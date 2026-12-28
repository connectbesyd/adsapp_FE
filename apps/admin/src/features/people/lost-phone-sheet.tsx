'use client';

import { type AdminActionResult, type AdminRole, type AdminUserDetail, phoneChangeRequestSchema, type PhoneChangeRequestInput, RECOVERY_MIN_PROOFS, RECOVERY_PROOF_LABELS, RECOVERY_PROOFS, type RecoveryProof } from '@adsapp/shared';
import { Button, Checkbox, Field, Notice, OptionList, PrefixInput, Sheet, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { Mail, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { adminApi } from '@/lib/api';
import { applyServerError } from '@/lib/forms';
import { phone } from '@/lib/format';
import { useAct } from '@/lib/queries';

/** Only for someone who logs in with a phone: staff have a login ID, and a blocked account stays as it is. */
export const canLosePhone = (user: AdminUserDetail) => user.status === 'active' && user.role !== 'staff' && !!user.phone;

/**
 * "Lost phone number" (A-12, 28 Dec 2026): support writes down what the person proved and the new
 * number, a manager or above approves. Only the super admin's own takes effect at once.
 */
export function LostPhoneButton({ user, role }: { user: AdminUserDetail; role: AdminRole }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" leftIcon={<Smartphone className="size-4" />} onClick={() => setOpen(true)}>
        Lost phone number
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Lost phone number"
        description={
          role === 'super_admin'
            ? 'Puts a new number on the account now and logs it out everywhere.'
            : 'Asks a manager or above to put a new number on the account. The account is told at once, so its real owner can stop it.'
        }
      >
        <LostPhoneForm user={user} role={role} onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

function LostPhoneForm({ user, role, onDone }: { user: AdminUserDetail; role: AdminRole; onDone: () => void }) {
  const act = useAct();
  const form = useForm<PhoneChangeRequestInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(phoneChangeRequestSchema),
    defaultValues: { phone: '', proofs: [], reason: '' },
  });
  const { register, control, handleSubmit, formState } = form;
  const { errors } = formState;
  const proofs = useWatch({ control, name: 'proofs' });
  // Checked when the form is sent, so ticking the first one doesn't already complain.
  const tick = (proof: RecoveryProof, on: boolean) =>
    form.setValue('proofs', on ? [...proofs, proof] : proofs.filter((p) => p !== proof), { shouldDirty: true, shouldValidate: formState.isSubmitted });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) =>
        void handleSubmit(async (v) => {
          try {
            await act(() => adminApi.post<AdminActionResult>(`/admin/users/${user.id}/phone-change`, v), ['user', 'users', 'approvals', 'overview'], 'Number changed');
            onDone();
          } catch (err) {
            applyServerError(form, err, { PHONE_IN_USE: 'This number already has an Adsapp account. The person can log in with it, or delete that account first.' });
          }
        })(e)
      }
    >
      {user.email && (
        <Notice tone="info" icon={<Mail className="size-5" />}>
          This account has an email. The person can log in with it and change the number in their profile, without us.
        </Notice>
      )}
      <Field label="New phone number" required hint={`Now ${phone(user.phone)}`} error={errors.phone?.message}>
        {(p) => <PrefixInput prefix="+91" {...p} type="tel" inputMode="numeric" autoComplete="off" maxLength={14} {...register('phone')} />}
      </Field>
      <fieldset className="flex flex-col gap-2" aria-describedby={errors.proofs ? 'proofs-error' : undefined}>
        <legend className="mb-2 text-sm font-semibold">
          What did they prove? <span className="text-muted font-normal">At least {RECOVERY_MIN_PROOFS}</span>
        </legend>
        <OptionList>
          {RECOVERY_PROOFS.map((proof) => (
            <Checkbox key={proof} label={RECOVERY_PROOF_LABELS[proof]} checked={proofs.includes(proof)} onChange={(e) => tick(proof, e.target.checked)} />
          ))}
        </OptionList>
        {errors.proofs && (
          <p id="proofs-error" role="alert" className="text-danger text-sm">
            {errors.proofs.message}
          </p>
        )}
      </fieldset>
      <Field label="What happened" required hint="What they told you and how you checked it. Never write or ask for an Aadhaar number." error={errors.reason?.message}>
        {(p) => <Textarea {...p} rows={3} maxLength={300} {...register('reason')} />}
      </Field>
      <FormError errors={errors} />
      <Button type="submit" size="lg" loading={formState.isSubmitting}>
        {role === 'super_admin' ? 'Change the number' : 'Send for approval'}
      </Button>
    </form>
  );
}
