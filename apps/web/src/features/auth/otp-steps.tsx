'use client';

import { emailSchema, otpCodeSchema, phoneSchema } from '@adsapp/shared';
import {
  Button,
  Checkbox,
  Field,
  FieldError,
  Input,
  OtpInput,
  PrefixInput,
  Segmented,
} from '@adsapp/ui';
import { Mail } from 'lucide-react';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import Link from 'next/link';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormError, formatCountdown } from '@/components/form-error';
import { applyServerError } from '@/lib/forms';
import { phone as formatPhone } from '@/lib/format';
import { useCountdown } from '@/lib/use-countdown';

export type OtpChannel = 'whatsapp' | 'email';

/** What the contact step hands to the container (already normalised by the shared schemas). */
export interface ContactValues {
  channel: OtpChannel;
  /** +91… for whatsapp (phone codes go by WhatsApp), lower-cased address for email. */
  target: string;
  consent: boolean;
}

const contactForm = z
  .object({
    channel: z.enum(['whatsapp', 'email']),
    phone: z.string(),
    email: z.string(),
    consent: z.boolean(),
  })
  .superRefine((v, ctx) => {
    // Same rules the API applies (auth.ts in @adsapp/shared); the API checks again.
    const r =
      v.channel === 'whatsapp' ? phoneSchema.safeParse(v.phone) : emailSchema.safeParse(v.email);
    if (!r.success) {
      ctx.addIssue({
        code: 'custom',
        path: [v.channel === 'whatsapp' ? 'phone' : 'email'],
        message: r.error.issues[0]?.message ?? 'Check this',
      });
    }
  });
type ContactForm = z.infer<typeof contactForm>;

/**
 * Step 1: phone or email. `requireConsent` adds the Terms checkbox (U-20);
 * the server refuses verify without it, so it is asked before the code.
 */
export function ContactStep({
  defaultChannel = 'whatsapp',
  requireConsent = true,
  submitLabel = 'Send code',
  onSubmit,
  whatsappUnavailable,
  lockChannel,
}: {
  defaultChannel?: OtpChannel;
  requireConsent?: boolean;
  submitLabel?: string;
  onSubmit: (values: ContactValues) => Promise<void>;
  /** The server said WHATSAPP_UNAVAILABLE: email only. */
  whatsappUnavailable?: boolean;
  /** Only `defaultChannel` (owner sign-up: phone step, then email step). */
  lockChannel?: boolean;
}) {
  const form = useForm<ContactForm>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(contactForm),
    defaultValues: {
      channel: whatsappUnavailable ? 'email' : defaultChannel,
      phone: '',
      email: '',
      consent: false,
    },
  });
  const { register, handleSubmit, watch, formState, setValue, setError } = form;
  const channel = watch('channel');

  const submit = handleSubmit(async (v) => {
    if (requireConsent && !v.consent) {
      setError('consent', { message: 'Please agree to continue' });
      return;
    }
    const target =
      v.channel === 'whatsapp' ? phoneSchema.parse(v.phone) : emailSchema.parse(v.email);
    try {
      await onSubmit({ channel: v.channel, target, consent: v.consent });
    } catch (e) {
      applyServerError(form, e);
    }
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {!whatsappUnavailable && !lockChannel && (
        <Segmented
          label="Log in with"
          value={channel}
          onChange={(c) => setValue('channel', c, { shouldValidate: false })}
          options={[
            { value: 'whatsapp', label: 'Phone' },
            { value: 'email', label: 'Email' },
          ]}
          className="w-full [&>label]:flex-1"
        />
      )}
      {channel === 'whatsapp' ? (
        <Field
          label="Mobile number"
          required
          hint="We'll send the code on WhatsApp."
          error={formState.errors.phone?.message}
        >
          {(p) => (
            <PrefixInput
              {...p}
              prefix="+91"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="98765 43210"
              autoFocus
              {...register('phone')}
            />
          )}
        </Field>
      ) : (
        <Field
          label="Email address"
          required
          hint="We'll send the code to this inbox."
          error={formState.errors.email?.message}
        >
          {(p) => (
            <Input
              {...p}
              icon={<Mail />}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              autoFocus
              {...register('email')}
            />
          )}
        </Field>
      )}
      {requireConsent && (
        <Checkbox
          {...register('consent')}
          error={formState.errors.consent?.message}
          label={
            <>
              I agree to the{' '}
              <Link
                href="/terms"
                className="text-primary-ink font-semibold underline"
                target="_blank"
              >
                Terms
              </Link>{' '}
              and{' '}
              <Link
                href="/privacy"
                className="text-primary-ink font-semibold underline"
                target="_blank"
              >
                Privacy Policy
              </Link>
            </>
          }
        />
      )}
      <FormError errors={formState.errors} />
      <Button type="submit" size="lg" block loading={formState.isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}

const codeForm = z.object({ code: otpCodeSchema });

/** Step 2: the 6-digit code, with the resend wait the server sent (`resendIn`). */
export function CodeStep({
  channel,
  target,
  resendAt,
  onSubmit,
  onResend,
  onChangeTarget,
  submitLabel = 'Verify',
}: {
  channel: OtpChannel;
  target: string;
  /** ms timestamp when "Resend code" opens. */
  resendAt: number;
  onSubmit: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onChangeTarget: () => void;
  submitLabel?: string;
}) {
  const form = useForm<{ code: string }>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(codeForm),
    defaultValues: { code: '' },
  });
  const { control, handleSubmit, formState, reset } = form;
  const wait = useCountdown(resendAt);

  const submit = handleSubmit(async ({ code }) => {
    try {
      await onSubmit(code);
    } catch (e) {
      applyServerError(form, e);
      reset({ code: '' }, { keepErrors: true });
    }
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <p className="text-muted text-sm">
        Enter the 6-digit code sent to{' '}
        <strong className="text-ink font-semibold">
          {channel === 'whatsapp' ? formatPhone(target) : target}
        </strong>
        .{' '}
        <button
          type="button"
          onClick={onChangeTarget}
          className="text-primary-ink font-semibold underline-offset-2 hover:underline"
        >
          Change
        </button>
      </p>
      <Controller
        control={control}
        name="code"
        render={({ field, fieldState }) => (
          <div className="flex flex-col gap-1.5">
            <OtpInput
              value={field.value}
              onChange={(v) => {
                field.onChange(v);
                if (v.length === 6) void submit();
              }}
              invalid={!!fieldState.error}
              autoFocus
            />
            {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
          </div>
        )}
      />
      <FormError errors={formState.errors} />
      <Button type="submit" size="lg" block loading={formState.isSubmitting}>
        {submitLabel}
      </Button>
      <div className="text-muted text-center text-sm">
        {wait > 0 ? (
          <span>Resend code in {formatCountdown(wait)}</span>
        ) : (
          <button
            type="button"
            className="text-primary-ink font-semibold hover:underline"
            onClick={() => {
              onResend().catch((e: unknown) => applyServerError(form, e));
            }}
          >
            Resend code
          </button>
        )}
      </div>
    </form>
  );
}
