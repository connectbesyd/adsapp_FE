'use client';

import { type AuthResult, authResultSchema, type OtpSent, otpSentSchema, type OwnerSignupPhoneVerified, ownerSignupPhoneVerifiedSchema } from '@adsapp/shared';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { withCaptcha } from '@/components/captcha-host';
import { SignupView } from '@/features/shop-auth/signup-view';
import { userApi } from '@/lib/api';

/** Owner sign-up (S-01): /auth/owner/signup/phone → /phone/verify → /email → /email/verify. */
export default function ShopSignupPage() {
  const router = useRouter();
  const token = useRef<string | null>(null);
  return (
    <SignupView
      sendPhone={async (phone) => (await withCaptcha((captchaToken) => userApi.post<OtpSent>('/auth/owner/signup/phone', { phone, captchaToken }, { auth: false, schema: otpSentSchema }))).resendIn}
      verifyPhone={async (phone, code) => {
        const r = await userApi.post<OwnerSignupPhoneVerified>('/auth/owner/signup/phone/verify', { phone, code }, { auth: false, schema: ownerSignupPhoneVerifiedSchema });
        token.current = r.signupToken;
      }}
      sendEmail={async (email) => (await withCaptcha((captchaToken) => userApi.post<OtpSent>('/auth/owner/signup/email', { signupToken: token.current, email, captchaToken }, { auth: false, schema: otpSentSchema }))).resendIn}
      verifyEmail={async (email, code, consent) => {
        const r = await userApi.post<AuthResult>('/auth/owner/signup/email/verify', { signupToken: token.current, email, code, consent }, { auth: false, schema: authResultSchema });
        userApi.session.set(r);
        router.push('/shop/setup/1');
      }}
    />
  );
}
