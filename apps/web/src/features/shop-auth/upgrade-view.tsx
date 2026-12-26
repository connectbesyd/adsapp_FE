'use client';

import { errorMessage } from '@adsapp/api';
import { type Profile } from '@adsapp/shared';
import { Button, Card, Notice } from '@adsapp/ui';
import { CheckCircle2, Circle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { VerifyContactFlow } from '@/features/auth/verify-phone';
import { phone as formatPhone } from '@/lib/format';

/**
 * Registering a shop while logged in (owner, 25 Dec 2026): what the account already verified isn't
 * asked again. Only a missing phone or email is, then one tap makes the account a shop owner
 * (POST /auth/owner/upgrade; the server checks both again).
 */
export function UpgradeView({
  profile,
  onUpgrade,
  onOtherAccount,
}: {
  profile: Pick<Profile, 'phone' | 'phoneVerified' | 'email' | 'emailVerified' | 'hasGoogle'>;
  onUpgrade: () => Promise<void>;
  /** Register with another phone and email instead (the full sign-up). */
  onOtherAccount: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const phoneOk = !!profile.phone && profile.phoneVerified;
  const emailOk = !!profile.email && profile.emailVerified;
  const missing = !phoneOk ? 'whatsapp' : !emailOk ? 'email' : null;

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold sm:text-2xl">
          {missing === 'whatsapp'
            ? 'Verify your mobile number'
            : missing === 'email'
              ? 'Verify your email'
              : 'Register your shop'}
        </h1>
        <p className="text-muted">
          {missing === 'whatsapp'
            ? 'We send a 6-digit code on WhatsApp.'
            : missing === 'email'
              ? 'Invoices and important updates go here.'
              : "You're logged in and already verified, so there are no codes to type."}
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        <Contact ok={phoneOk} label="Mobile number" value={profile.phone && formatPhone(profile.phone)} />
        <Contact ok={emailOk} label="Email" value={profile.email} />
      </ul>
      {missing ? (
        // A new form for each: the phone's code step must not carry over to the email.
        <VerifyContactFlow key={missing} channel={missing} />
      ) : (
        <>
          {profile.hasGoogle && (
            <Notice tone="info">
              Shop accounts can&apos;t log in with Google. Next time, log in with a code to this number or
              email.
            </Notice>
          )}
          {error && <Notice tone="danger">{error}</Notice>}
          <Button
            size="lg"
            block
            loading={busy}
            onClick={() => {
              setBusy(true);
              setError(null);
              onUpgrade().catch((e: unknown) => {
                setError(errorMessage(e));
                setBusy(false);
              });
            }}
          >
            Continue
          </Button>
          <p className="text-muted text-center text-sm">
            By continuing you agree to the{' '}
            <Link href="/terms" className="text-primary-ink font-semibold underline">
              Terms
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="text-primary-ink font-semibold underline">
              Privacy Policy
            </Link>
            .
          </p>
        </>
      )}
      <Button variant="ghost" size="sm" className="self-center" onClick={onOtherAccount}>
        Use a different number and email
      </Button>
    </Card>
  );
}

function Contact({ ok, label, value }: { ok: boolean; label: string; value: string | null }) {
  return (
    <li className="flex min-w-0 items-center gap-2.5">
      {ok ? (
        <CheckCircle2 className="text-success size-5 shrink-0" aria-hidden />
      ) : (
        <Circle className="text-muted size-5 shrink-0" aria-hidden />
      )}
      <span className="flex min-w-0 flex-col">
        <span className="text-muted text-xs">{label}</span>
        <span className="truncate font-medium">{ok ? value : 'Not verified yet'}</span>
      </span>
    </li>
  );
}
