'use client';

import { staffChangePasswordSchema, type StaffChangePasswordInput } from '@adsapp/shared';
import { Button, Card, Field, PasswordInput } from '@adsapp/ui';
import { Lock } from '@/components/solid-icons';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';

/** A staff member changes their own password (S-18). */
export function PasswordView({ onSubmit }: { onSubmit: (v: StaffChangePasswordInput) => Promise<void> }) {
  const form = useForm<StaffChangePasswordInput>({ mode: 'onBlur', reValidateMode: 'onBlur', resolver: standardSchemaResolver(staffChangePasswordSchema), defaultValues: { currentPassword: '', newPassword: '' } });
  const { register, handleSubmit, formState } = form;
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Change password" />
      <Card className="max-w-lg p-4 sm:p-6">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={handleSubmit(async (v) => {
            try {
              await onSubmit(v);
              form.reset();
            } catch (e) {
              applyServerError(form, e, { INVALID_CREDENTIALS: 'Your current password is wrong.' });
            }
          })}
        >
          <Field label="Current password" required error={formState.errors.currentPassword?.message}>
            {(p) => <PasswordInput {...p} icon={<Lock />} autoComplete="current-password" {...register('currentPassword')} />}
          </Field>
          <Field label="New password" required hint="At least 8 characters" error={formState.errors.newPassword?.message}>
            {(p) => <PasswordInput {...p} icon={<Lock />} autoComplete="new-password" {...register('newPassword')} />}
          </Field>
          <FormError errors={formState.errors} />
          <Button type="submit" loading={formState.isSubmitting} className="self-start">
            Change password
          </Button>
        </form>
      </Card>
    </div>
  );
}
