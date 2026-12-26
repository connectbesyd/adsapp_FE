'use client';

import { type AuthResult, type OtpSent, type OwnerSignupPhoneVerified } from '@adsapp/shared';
import { isApiError } from '@adsapp/api';
import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { withCaptcha } from '@/components/captcha-host';
import { SignupView } from '@/features/shop-auth/signup-view';
import { UpgradeView } from '@/features/shop-auth/upgrade-view';
import { userApi } from '@/lib/api';
import { useUserSession } from '@/lib/session';
import { useProfile } from '@/queries/account';

/**
 * Owner sign-up (S-01). A guest verifies a phone, then an email:
 * /auth/owner/signup/phone → /phone/verify → /email → /email/verify.
 * Someone logged in keeps what they verified and is asked only for what is
 * missing, then /auth/owner/upgrade. An owner goes to their dashboard, which
 * opens the wizard when there is no shop yet.
 */
export default function ShopSignupPage() {
  const router = useRouter();
  const session = useUserSession();
  const profile = useProfile();
  const token = useRef<string | null>(null);
  /** This page is making the owner: it opens the wizard itself. */
  const finishing = useRef(false);
  const [otherAccount, setOtherAccount] = useState(false);

  const isOwner = session.user?.role === 'owner';
  useEffect(() => {
    if (isOwner && !finishing.current) router.replace('/shop');
  }, [isOwner, router]);

  const finish = (r: AuthResult) => {
    finishing.current = true;
    userApi.session.set(r);
    router.push('/shop/setup/1');
  };

  if (session.status === 'unknown' || isOwner) return <Waiting />;
  if (session.status === 'authenticated' && !otherAccount) {
    if (profile.isPending) return <Waiting />;
    if (profile.isError) {
      return (
        <Card>
          <ErrorState onRetry={() => void profile.refetch()} />
        </Card>
      );
    }
    return (
      <UpgradeView
        profile={profile.data}
        onOtherAccount={() => setOtherAccount(true)}
        onUpgrade={async () => {
          try {
            finish(await userApi.post<AuthResult>('/auth/owner/upgrade', {}, { schema: 'authResultSchema' }));
          } catch (e) {
            // The page was out of date: show the step that is missing.
            if (isApiError(e, 'PHONE_NOT_VERIFIED') || isApiError(e, 'EMAIL_NOT_VERIFIED')) void profile.refetch();
            throw e;
          }
        }}
      />
    );
  }

  return (
    <SignupView
      sendPhone={async (phone) => (await withCaptcha((captchaToken) => userApi.post<OtpSent>('/auth/owner/signup/phone', { phone, captchaToken }, { auth: false, schema: 'otpSentSchema' }))).resendIn}
      verifyPhone={async (phone, code) => {
        const r = await userApi.post<OwnerSignupPhoneVerified>('/auth/owner/signup/phone/verify', { phone, code }, { auth: false, schema: 'ownerSignupPhoneVerifiedSchema' });
        token.current = r.signupToken;
      }}
      sendEmail={async (email) => (await withCaptcha((captchaToken) => userApi.post<OtpSent>('/auth/owner/signup/email', { signupToken: token.current, email, captchaToken }, { auth: false, schema: 'otpSentSchema' }))).resendIn}
      verifyEmail={async (email, code, consent) =>
        finish(await userApi.post<AuthResult>('/auth/owner/signup/email/verify', { signupToken: token.current, email, code, consent }, { auth: false, schema: 'authResultSchema' }))
      }
    />
  );
}

function Waiting() {
  return (
    <div className="flex justify-center py-12">
      <Spinner />
    </div>
  );
}
