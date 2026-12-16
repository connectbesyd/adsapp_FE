'use client';

import { safeNextPath } from '@adsapp/api';
import { type AdminChallenge, adminChallengeSchema, type AuthResult, authResultSchema } from '@adsapp/shared';
import { useRouter, useSearchParams } from 'next/navigation';
import { AdminLoginView } from '@/features/auth/auth-views';
import { adminApi } from '@/lib/api';

/** Admin login (A-01): /auth/admin/login → /auth/admin/login/verify. */
export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <AdminLoginView
      expired={params.get('expired') === '1'}
      onPassword={async (v) => {
        const c = await adminApi.post<AdminChallenge>('/auth/admin/login', v, { auth: false, schema: adminChallengeSchema });
        return { challengeId: c.challengeId, resendIn: c.resendIn };
      }}
      onCode={async (challengeId, code) => {
        const r = await adminApi.post<AuthResult>('/auth/admin/login/verify', { challengeId, code }, { auth: false, schema: authResultSchema });
        adminApi.session.set(r);
        // Only a path in the panel: `?next=//other.site` must not leave it (open redirect).
        router.replace(safeNextPath(params.get('next')));
      }}
    />
  );
}
