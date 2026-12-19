'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { sendContactCode, verifyContact } from '@/queries/account';
import { CodeStep, ContactStep } from './otp-steps';

/**
 * Adds or replaces the account's mobile number, proved by a WhatsApp code
 * (POST /me/contact/otp + /me/contact/verify). Needed before ordering,
 * booking an appointment, posting an event or claiming a coupon (PHONE_NOT_VERIFIED).
 * PHONE_IN_USE and the code errors come from the server.
 */
export function VerifyPhoneFlow({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const [phone, setPhone] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);

  if (!phone) {
    return (
      <ContactStep
        defaultChannel="whatsapp"
        lockChannel
        requireConsent={false}
        submitLabel="Send code on WhatsApp"
        onSubmit={async (v) => {
          setResendAt(Date.now() + (await sendContactCode('whatsapp', v.target)) * 1000);
          setPhone(v.target);
        }}
      />
    );
  }
  return (
    <CodeStep
      channel="whatsapp"
      target={phone}
      resendAt={resendAt}
      onChangeTarget={() => setPhone(null)}
      onResend={async () =>
        setResendAt(Date.now() + (await sendContactCode('whatsapp', phone)) * 1000)
      }
      submitLabel="Verify"
      onSubmit={async (code) => {
        const p = await verifyContact('whatsapp', phone, code);
        qc.setQueryData(['profile', p.id], p);
        onDone();
      }}
    />
  );
}
