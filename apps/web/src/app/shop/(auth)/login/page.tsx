'use client';

import { type AuthResult, authResultSchema } from '@adsapp/shared';
import { useRouter, useSearchParams } from 'next/navigation';
import { sendOtp, verifyOtp } from '@/features/auth/login-flow';
import { ShopLoginView } from '@/features/shop-auth/shop-login-view';
import { staffApi } from '@/lib/api';

/** Shop login (S-01, S-18): owner by OTP, staff by login ID + password. */
export default function ShopLoginPage() {
  const router = useRouter();
  const next = useSearchParams().get('next');
  const go = () => router.push(next?.startsWith('/shop') ? next : '/shop');
  return (
    <ShopLoginView
      sendCode={async (c) => Math.max(0, Math.round((await sendOtp(c) - Date.now()) / 1000))}
      verifyCode={async (c, code) => {
        await verifyOtp(c, code);
        go();
      }}
      staffLogin={async (v) => {
        const r = await staffApi.post<AuthResult>('/auth/staff/login', v, { auth: false, schema: authResultSchema });
        staffApi.session.set(r);
        go();
      }}
    />
  );
}
