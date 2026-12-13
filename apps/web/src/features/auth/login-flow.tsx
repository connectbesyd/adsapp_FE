'use client';

import { isApiError } from '@adsapp/api';
import { type AuthResult, authResultSchema, type OtpSent, otpSentSchema } from '@adsapp/shared';
import { Divider, Notice } from '@adsapp/ui';
import { useState } from 'react';
import { withCaptcha } from '@/components/captcha-host';
import { userApi } from '@/lib/api';
import { env } from '@/lib/env';
import { useIsNativeApp } from '@/lib/native';
import { GoogleButton } from './google-button';
import { CodeStep, ContactStep, type ContactValues } from './otp-steps';

/** Body of /auth/otp/send and /auth/otp/verify for the chosen channel. */
export const target = (c: ContactValues) =>
  c.channel === 'whatsapp'
    ? { channel: 'whatsapp' as const, phone: c.target }
    : { channel: 'email' as const, email: c.target };

/** POST /auth/otp/send → ms timestamp when "Resend" opens. */
export async function sendOtp(c: ContactValues): Promise<number> {
  const r = await withCaptcha((captchaToken) =>
    userApi.post<OtpSent>('/auth/otp/send', { ...target(c), captchaToken }, { auth: false, schema: otpSentSchema }),
  );
  return Date.now() + r.resendIn * 1000;
}

/** POST /auth/otp/verify; the server checks the code and creates the account on first login. */
export async function verifyOtp(c: ContactValues, code: string): Promise<AuthResult> {
  const r = await userApi.post<AuthResult>(
    '/auth/otp/verify',
    { ...target(c), code, consent: true },
    { auth: false, schema: authResultSchema },
  );
  userApi.session.set(r);
  return r;
}

/** End-user login (U-11, U-20): phone or email OTP, or Continue with Google. */
export function LoginFlow({ onDone }: { onDone: (r: AuthResult) => void }) {
  const [contact, setContact] = useState<ContactValues | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [whatsappDown, setWhatsappDown] = useState(false);
  // Google refuses sign-in inside app WebViews (disallowed_useragent); the
  // app needs native Google sign-in before this button can show there.
  const native = useIsNativeApp();
  const google = !!env.googleClientId && !native;

  if (contact) {
    return (
      <CodeStep
        channel={contact.channel}
        target={contact.target}
        resendAt={resendAt}
        onChangeTarget={() => setContact(null)}
        onResend={async () => setResendAt(await sendOtp(contact))}
        onSubmit={async (code) => onDone(await verifyOtp(contact, code))}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {whatsappDown && (
        <Notice tone="info">
          WhatsApp codes aren't available right now. We'll email you a code instead.
        </Notice>
      )}
      <ContactStep
        key={whatsappDown ? 'email-only' : 'both'}
        whatsappUnavailable={whatsappDown}
        onSubmit={async (values) => {
          try {
            setResendAt(await sendOtp(values));
            setContact(values);
          } catch (e) {
            if (isApiError(e, 'WHATSAPP_UNAVAILABLE')) setWhatsappDown(true);
            throw e;
          }
        }}
      />
      {google && (
        <>
          <div className="text-muted flex items-center gap-3 text-sm">
            <Divider className="flex-1" /> or <Divider className="flex-1" />
          </div>
          <GoogleButton onDone={onDone} />
        </>
      )}
      <p className="text-muted text-center text-sm">
        Shop owner or staff?{' '}
        <a href="/shop/login" className="text-primary-ink font-semibold hover:underline">
          Log in to your shop
        </a>
      </p>
    </div>
  );
}
