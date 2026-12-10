'use client';

import { useSyncExternalStore } from 'react';
import { SetupPasswordView } from '@/features/auth/auth-views';
import { adminApi } from '@/lib/api';

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};

/** The token arrives in the URL fragment (#token=…), which browsers never send to a server. */
function useHashToken(): string | null {
  return useSyncExternalStore(subscribe, () => new URLSearchParams(window.location.hash.slice(1)).get('token'), () => null);
}

/** Set a password from the invite or reset link (A-02): POST /auth/admin/setup-password. */
export default function SetupPasswordPage() {
  const token = useHashToken();
  return <SetupPasswordView hasToken={token !== null} onSubmit={async (password) => void (await adminApi.post('/auth/admin/setup-password', { token, password }, { auth: false }))} />;
}
