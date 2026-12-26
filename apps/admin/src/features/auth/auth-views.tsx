'use client';

import { isApiError } from '@adsapp/api';
import { ADMIN_PASSWORD_MIN_LENGTH, adminLoginSchema, otpCodeSchema } from '@adsapp/shared';
import { Button, Card, Field, Input, Notice, OtpInput, PasswordInput } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { CheckCircle2, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { AdminBrand } from '@/components/shell/brand';
import { FormError, formatCountdown } from '@/components/form-error';
import { applyServerError } from '@/lib/forms';
import { useCountdown } from '@/lib/use-countdown';
import { Turnstile } from './turnstile';

/** Login and set password: the white bar and the centred card of the user app's shop login. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-surface flex h-[calc(5rem+env(safe-area-inset-top))] items-center px-4 pt-[env(safe-area-inset-top)] sm:px-8">
        <AdminBrand />
      </header>
      <main id="main" className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-3 py-6 sm:px-0 sm:py-12">
        <Card className="p-5 sm:p-8">{children}</Card>
      </main>
    </div>
  );
}

type Login = z.input<typeof adminLoginSchema>;

/** ms timestamp `seconds` from now. */
const inSeconds = (seconds: number) => Date.now() + seconds * 1000;

/**
 * Admin login (A-01): email + password, then the code emailed to the admin.
 * The server locks this connection after 5 wrong passwords (ACCOUNT_LOCKED)
 * and logs IP/device. After many wrong passwords on the email from anywhere it
 * answers CAPTCHA_REQUIRED: the Turnstile check appears and its token goes
 * with the next try (one token per try).
 */
export function AdminLoginView({
  onPassword,
  onCode,
  expired,
}: {
  /** Resolves with the challenge id and seconds until a resend. */
  onPassword: (v: Login) => Promise<{ challengeId: string; resendIn: number }>;
  onCode: (challengeId: string, code: string) => Promise<void>;
  /** Shown after an idle logout (SESSION_EXPIRED). */
  expired?: boolean;
}) {
  const [challenge, setChallenge] = useState<{ id: string; email: string; resendAt: number } | null>(null);
  const form = useForm<Login>({ mode: 'onBlur', reValidateMode: 'onBlur', resolver: standardSchemaResolver(adminLoginSchema), defaultValues: { email: '', password: '' } });
  const codeForm = useForm<{ code: string }>({ mode: 'onBlur', reValidateMode: 'onBlur', resolver: standardSchemaResolver(z.object({ code: otpCodeSchema })), defaultValues: { code: '' } });
  const wait = useCountdown(challenge?.resendAt ?? null);
  /** Set once the server asks for the check; `attempt` remounts the widget for a fresh token. */
  const [captcha, setCaptcha] = useState<{ siteKey: string; attempt: number } | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  if (challenge) {
    return (
      <AuthFrame>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={codeForm.handleSubmit(async ({ code }) => {
            try {
              await onCode(challenge.id, code);
            } catch (e) {
              applyServerError(codeForm, e);
              codeForm.setValue('code', '');
            }
          })}
        >
          <h1 className="text-[22px] leading-7 font-extrabold">Check your email</h1>
          <p className="text-muted">
            We sent a 6-digit code to <strong className="text-ink">{challenge.email}</strong>.
          </p>
          <Controller control={codeForm.control} name="code" render={({ field, fieldState }) => <OtpInput value={field.value} onChange={field.onChange} invalid={!!fieldState.error} autoFocus />} />
          <FormError errors={codeForm.formState.errors} />
          <Button type="submit" size="lg" loading={codeForm.formState.isSubmitting}>
            Verify and log in
          </Button>
          <p className="text-center text-sm text-muted">
            {wait > 0 ? `Didn't get it? Log in again in ${formatCountdown(wait)}` : (
              <button type="button" className="font-semibold text-primary-ink hover:underline" onClick={() => setChallenge(null)}>
                Start again
              </button>
            )}
          </p>
        </form>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async (v) => {
          try {
            const c = await onPassword({ ...v, captchaToken: captchaToken ?? undefined });
            setChallenge({ id: c.challengeId, email: v.email, resendAt: inSeconds(c.resendIn) });
          } catch (e) {
            // A token works once: show a fresh check for the next try.
            const siteKey = isApiError(e, 'CAPTCHA_REQUIRED') ? e.details.siteKey : undefined;
            if (typeof siteKey === 'string') {
              setCaptcha((prev) => ({ siteKey, attempt: (prev?.attempt ?? 0) + 1 }));
            } else if (captcha) {
              setCaptcha({ ...captcha, attempt: captcha.attempt + 1 });
            }
            setCaptchaToken(null);
            applyServerError(form, e, { INVALID_CREDENTIALS: 'Wrong email or password.' });
          }
        })}
      >
        <h1 className="text-[22px] leading-7 font-extrabold">Admin login</h1>
        {expired && <Notice tone="warning">You were logged out after 30 minutes without activity.</Notice>}
        <Field label="Email" required error={form.formState.errors.email?.message}>
          {(p) => <Input {...p} icon={<Mail />} type="email" autoComplete="username" {...form.register('email')} />}
        </Field>
        <Field label="Password" required error={form.formState.errors.password?.message}>
          {(p) => <PasswordInput {...p} icon={<Lock />} autoComplete="current-password" {...form.register('password')} />}
        </Field>
        {captcha && <Turnstile key={captcha.attempt} siteKey={captcha.siteKey} onToken={setCaptchaToken} />}
        <FormError errors={form.formState.errors} />
        <Button type="submit" size="lg" loading={form.formState.isSubmitting} disabled={!!captcha && !captchaToken}>
          Continue
        </Button>
      </form>
    </AuthFrame>
  );
}

const setForm = z
  .object({ password: z.string().min(ADMIN_PASSWORD_MIN_LENGTH, `Use at least ${ADMIN_PASSWORD_MIN_LENGTH} characters`).max(256), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The passwords don't match", path: ['confirm'] });

/** Set a password from the one-time invite or reset link (A-02). */
export function SetupPasswordView({ hasToken, onSubmit }: { hasToken: boolean; onSubmit: (password: string) => Promise<void> }) {
  const [done, setDone] = useState(false);
  const form = useForm<z.infer<typeof setForm>>({ mode: 'onBlur', reValidateMode: 'onBlur', resolver: standardSchemaResolver(setForm), defaultValues: { password: '', confirm: '' } });
  if (!hasToken) {
    return (
      <AuthFrame>
        <Notice tone="danger" title="This link is incomplete">Open the link from your email again, or ask for a new one.</Notice>
      </AuthFrame>
    );
  }
  if (done) {
    return (
      <AuthFrame>
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="size-12 text-success" aria-hidden />
          <h1 className="text-[22px] leading-7 font-extrabold">Password set</h1>
          <a href="/login" className="font-semibold text-primary-ink hover:underline">
            Log in
          </a>
        </div>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit(async (v) => {
          try {
            await onSubmit(v.password);
            setDone(true);
          } catch (e) {
            applyServerError(form, e);
          }
        })}
      >
        <h1 className="text-[22px] leading-7 font-extrabold">Set your password</h1>
        <p className="text-muted">At least {ADMIN_PASSWORD_MIN_LENGTH} characters. You'll also get an email code each time you log in.</p>
        <Field label="New password" required error={form.formState.errors.password?.message}>
          {(p) => <PasswordInput {...p} icon={<Lock />} autoComplete="new-password" {...form.register('password')} />}
        </Field>
        <Field label="Repeat it" required error={form.formState.errors.confirm?.message}>
          {(p) => <PasswordInput {...p} icon={<Lock />} autoComplete="new-password" {...form.register('confirm')} />}
        </Field>
        <FormError errors={form.formState.errors} />
        <Button type="submit" size="lg" loading={form.formState.isSubmitting}>
          Set password
        </Button>
      </form>
    </AuthFrame>
  );
}
