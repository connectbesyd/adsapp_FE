'use client';

import { isApiError } from '@adsapp/api';
import { Card, Notice, Progress } from '@adsapp/ui';
import Link from 'next/link';
import { useState } from 'react';
import { CodeStep, ContactStep } from '@/features/auth/otp-steps';

type Stage =
  | { at: 'phone' }
  | { at: 'phone-code'; phone: string }
  | { at: 'email' }
  | { at: 'email-code'; email: string; consent: boolean };

/**
 * Owner sign-up (S-01): phone OTP, then email OTP. An already-registered
 * phone or email is refused by the server before any code is sent
 * (ALREADY_REGISTERED → "Log in instead"). No Google for shop accounts.
 */
export function SignupView({
  sendPhone,
  verifyPhone,
  sendEmail,
  verifyEmail,
}: {
  /** Resolves with seconds until resend. */
  sendPhone: (phone: string) => Promise<number>;
  verifyPhone: (phone: string, code: string) => Promise<void>;
  sendEmail: (email: string) => Promise<number>;
  verifyEmail: (email: string, code: string, consent: boolean) => Promise<void>;
}) {
  const [stage, setStage] = useState<Stage>({ at: 'phone' });
  const [resendAt, setResendAt] = useState(0);
  const [expired, setExpired] = useState(false);
  const [registered, setRegistered] = useState(false);
  const step = stage.at.startsWith('phone') ? 1 : 2;

  /** SIGNUP_EXPIRED means the phone step must be done again. */
  async function guard<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      if (isApiError(e, 'SIGNUP_EXPIRED')) {
        setExpired(true);
        setStage({ at: 'phone' });
      }
      if (isApiError(e, 'ALREADY_REGISTERED')) setRegistered(true);
      throw e;
    }
  }

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-8">
      <div className="flex flex-col gap-2">
        <p className="text-primary-ink text-sm font-semibold">Step {step} of 2</p>
        <Progress value={step === 1 ? 33 : 75} label="Sign-up progress" />
        <h1 className="text-xl font-semibold sm:text-2xl">
          {step === 1 ? 'Verify your mobile number' : 'Verify your email'}
        </h1>
        <p className="text-muted">
          {step === 1
            ? 'We send a 6-digit code on WhatsApp.'
            : 'Invoices and important updates go here.'}
        </p>
      </div>
      {expired && (
        <Notice tone="warning">Sign-up timed out. Please verify your phone again.</Notice>
      )}
      {registered && (
        <Notice
          tone="info"
          action={
            <Link href="/shop/login" className="font-semibold underline">
              Log in instead
            </Link>
          }
        >
          This already has a shop on Adsapp.
        </Notice>
      )}

      {stage.at === 'phone' && (
        <ContactStep
          defaultChannel="whatsapp"
          lockChannel
          requireConsent={false}
          onSubmit={(v) =>
            guard(async () => {
              setRegistered(false);
              const wait = await sendPhone(v.target);
              setResendAt(Date.now() + wait * 1000);
              setExpired(false);
              setStage({ at: 'phone-code', phone: v.target });
            })
          }
        />
      )}
      {stage.at === 'phone-code' && (
        <CodeStep
          channel="whatsapp"
          target={stage.phone}
          resendAt={resendAt}
          onChangeTarget={() => setStage({ at: 'phone' })}
          onResend={async () => setResendAt(Date.now() + (await sendPhone(stage.phone)) * 1000)}
          onSubmit={(code) =>
            guard(async () => {
              await verifyPhone(stage.phone, code);
              setStage({ at: 'email' });
            })
          }
        />
      )}
      {stage.at === 'email' && (
        <ContactStep
          defaultChannel="email"
          lockChannel
          requireConsent
          onSubmit={(v) =>
            guard(async () => {
              setRegistered(false);
              const wait = await sendEmail(v.target);
              setResendAt(Date.now() + wait * 1000);
              setStage({ at: 'email-code', email: v.target, consent: v.consent });
            })
          }
        />
      )}
      {stage.at === 'email-code' && (
        <CodeStep
          channel="email"
          target={stage.email}
          resendAt={resendAt}
          onChangeTarget={() => setStage({ at: 'email' })}
          onResend={async () => setResendAt(Date.now() + (await sendEmail(stage.email)) * 1000)}
          onSubmit={(code) => guard(() => verifyEmail(stage.email, code, stage.consent))}
          submitLabel="Verify and continue"
        />
      )}

      <p className="text-muted text-center text-sm">
        Already have a shop?{' '}
        <Link href="/shop/login" className="text-primary-ink font-semibold hover:underline">
          Log in
        </Link>
      </p>
    </Card>
  );
}
