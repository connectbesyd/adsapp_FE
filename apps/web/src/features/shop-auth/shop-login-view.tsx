'use client';

import { isApiError } from '@adsapp/api';
import { STAFF_PASSWORD_MIN_LENGTH, type StaffLoginInput } from '@adsapp/shared';
import { Button, Card, Checkbox, Field, Input, Notice, PasswordInput, Segmented } from '@adsapp/ui';
import { AtSign } from 'lucide-react';
import { Lock } from '@/components/solid-icons';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormError } from '@/components/form-error';
import { CodeStep, ContactStep, type ContactValues } from '@/features/auth/otp-steps';
import { applyServerError } from '@/lib/forms';

/** Shop login (S-01, S-18): owners by phone or email OTP; staff by login ID + password. */
export function ShopLoginView({
  sendCode,
  verifyCode,
  staffLogin,
}: {
  /** Resolves with seconds until resend. */
  sendCode: (v: ContactValues) => Promise<number>;
  verifyCode: (v: ContactValues, code: string) => Promise<void>;
  staffLogin: (v: StaffLoginInput) => Promise<void>;
}) {
  const [who, setWho] = useState<'owner' | 'staff'>('owner');
  const [contact, setContact] = useState<ContactValues | null>(null);
  const [resendAt, setResendAt] = useState(0);

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold sm:text-2xl">Log in to your shop</h1>
        <p className="text-muted">
          Owners use their phone or email. Staff use the login ID from the owner.
        </p>
      </div>
      <Segmented
        label="I am"
        value={who}
        onChange={(w) => {
          setWho(w);
          setContact(null);
        }}
        options={[
          { value: 'owner', label: 'Shop owner' },
          { value: 'staff', label: 'Staff' },
        ]}
        className="w-full [&>label]:flex-1"
      />
      {who === 'owner' ? (
        contact ? (
          <CodeStep
            channel={contact.channel}
            target={contact.target}
            resendAt={resendAt}
            onChangeTarget={() => setContact(null)}
            onResend={async () => setResendAt(Date.now() + (await sendCode(contact)) * 1000)}
            onSubmit={(code) => verifyCode(contact, code)}
            submitLabel="Log in"
          />
        ) : (
          <ContactStep
            onSubmit={async (v) => {
              setResendAt(Date.now() + (await sendCode(v)) * 1000);
              setContact(v);
            }}
          />
        )
      ) : (
        <StaffLoginForm onSubmit={staffLogin} />
      )}
      <p className="text-muted text-center text-sm">
        New to Adsapp?{' '}
        <Link href="/shop/signup" className="text-primary-ink font-semibold hover:underline">
          Register your shop
        </Link>
      </p>
    </Card>
  );
}

const staffForm = z.object({
  loginId: z.string().trim().min(1, 'Enter your login ID').max(100),
  password: z.string().min(1, 'Enter your password').max(256),
  newPassword: z.string(),
  consent: z.boolean(),
});
type StaffForm = z.infer<typeof staffForm>;

/** A temporary password answers PASSWORD_CHANGE_REQUIRED: ask for a new one and send again. */
function StaffLoginForm({ onSubmit }: { onSubmit: (v: StaffLoginInput) => Promise<void> }) {
  const [mustChange, setMustChange] = useState(false);
  const form = useForm<StaffForm>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(staffForm),
    defaultValues: { loginId: '', password: '', newPassword: '', consent: false },
  });
  const { register, handleSubmit, formState, setError } = form;

  const submit = handleSubmit(async (v) => {
    if (mustChange) {
      if (v.newPassword.length < STAFF_PASSWORD_MIN_LENGTH) {
        setError('newPassword', {
          message: `Use at least ${STAFF_PASSWORD_MIN_LENGTH} characters`,
        });
        return;
      }
      if (!v.consent) {
        setError('consent', { message: 'Please agree to continue' });
        return;
      }
    }
    try {
      await onSubmit(
        mustChange
          ? { loginId: v.loginId, password: v.password, newPassword: v.newPassword, consent: true }
          : { loginId: v.loginId, password: v.password },
      );
    } catch (e) {
      if (isApiError(e, 'PASSWORD_CHANGE_REQUIRED')) {
        setMustChange(true);
        return;
      }
      applyServerError(form, e);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field
        label="Login ID"
        required
        hint="Looks like ravi@your-shop-name"
        error={formState.errors.loginId?.message}
      >
        {(p) => (
          <Input
            {...p}
            icon={<AtSign />}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            readOnly={mustChange}
            {...register('loginId')}
          />
        )}
      </Field>
      <Field
        label={mustChange ? 'Temporary password' : 'Password'}
        required
        error={formState.errors.password?.message}
      >
        {(p) => (
          <PasswordInput
            {...p}
            icon={<Lock />}
            autoComplete="current-password"
            readOnly={mustChange}
            {...register('password')}
          />
        )}
      </Field>
      {mustChange && (
        <>
          <Notice tone="info">This is your first login. Choose your own password.</Notice>
          <Field
            label="New password"
            required
            hint={`At least ${STAFF_PASSWORD_MIN_LENGTH} characters`}
            error={formState.errors.newPassword?.message}
          >
            {(p) => (
              <PasswordInput
                {...p}
                icon={<Lock />}
                autoComplete="new-password"
                autoFocus
                {...register('newPassword')}
              />
            )}
          </Field>
          <Checkbox
            {...register('consent')}
            error={formState.errors.consent?.message}
            label={
              <>
                I agree to the{' '}
                <Link href="/terms" className="text-primary-ink font-semibold underline">
                  Terms
                </Link>{' '}
                and{' '}
                <Link href="/privacy" className="text-primary-ink font-semibold underline">
                  Privacy Policy
                </Link>
              </>
            }
          />
        </>
      )}
      <FormError errors={formState.errors} />
      <Button type="submit" size="lg" block loading={formState.isSubmitting}>
        {mustChange ? 'Save password and log in' : 'Log in'}
      </Button>
    </form>
  );
}
