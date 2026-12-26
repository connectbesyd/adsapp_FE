'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { sendContactCode, verifyContact } from '@/queries/account';
import { CodeStep, ContactStep } from './otp-steps';

type Channel = 'whatsapp' | 'email';

/**
 * Adds or replaces the account's mobile number (proved by a WhatsApp code) or email
 * (POST /me/contact/otp + /me/contact/verify). The phone is needed before ordering,
 * booking an appointment, posting an event or claiming a coupon (PHONE_NOT_VERIFIED);
 * both before registering a shop. PHONE_IN_USE, EMAIL_IN_USE and the code errors
 * come from the server.
 */
export function VerifyContactFlow({ channel, onDone }: { channel: Channel; onDone?: () => void }) {
  const qc = useQueryClient();
  const [target, setTarget] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const send = async (to: string) =>
    setResendAt(Date.now() + (await sendContactCode(channel, to)) * 1000);

  if (!target) {
    return (
      <ContactStep
        defaultChannel={channel}
        lockChannel
        requireConsent={false}
        submitLabel={channel === 'whatsapp' ? 'Send code on WhatsApp' : 'Send code'}
        onSubmit={async (v) => {
          await send(v.target);
          setTarget(v.target);
        }}
      />
    );
  }
  return (
    <CodeStep
      channel={channel}
      target={target}
      resendAt={resendAt}
      onChangeTarget={() => setTarget(null)}
      onResend={() => send(target)}
      submitLabel="Verify"
      onSubmit={async (code) => {
        const p = await verifyContact(channel, target, code);
        qc.setQueryData(['profile', p.id], p);
        onDone?.();
      }}
    />
  );
}

export function VerifyPhoneFlow({ onDone }: { onDone: () => void }) {
  return <VerifyContactFlow channel="whatsapp" onDone={onDone} />;
}
