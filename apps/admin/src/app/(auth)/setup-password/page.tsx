'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { SetupPasswordView } from '@/features/auth/auth-views';
import { adminApi } from '@/lib/api';

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};

/** Kept once read, so the address bar (and history) can drop it. */
let captured: string | null = null;
function readToken(): string | null {
  const fromHash = new URLSearchParams(window.location.hash.slice(1)).get('token');
  if (fromHash) captured = fromHash;
  return captured;
}

/**
 * The token arrives in the URL fragment (#token=…), which browsers never send
 * to a server. Once read it is removed from the address bar, so it doesn't
 * stay in the browser history or show on a shared screen.
 */
function useHashToken(): string | null {
  const token = useSyncExternalStore(subscribe, readToken, () => null);
  useEffect(() => {
    if (token && window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }, [token]);
  return token;
}

/** Set a password from the invite or reset link (A-02): POST /auth/admin/setup-password. */
export default function SetupPasswordPage() {
  const token = useHashToken();
  return <SetupPasswordView hasToken={token !== null} onSubmit={async (password) => void (await adminApi.post('/auth/admin/setup-password', { token, password }, { auth: false }))} />;
}
