'use client';

import { errorMessage } from '@adsapp/api';
import { type AuthResult, authResultSchema } from '@adsapp/shared';
import { Notice } from '@adsapp/ui';
import { useEffect, useRef, useState } from 'react';
import { userApi } from '@/lib/api';
import { env } from '@/lib/env';

interface GoogleId {
  initialize(o: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let loading: Promise<void> | null = null;
function loadGis(): Promise<void> {
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Google sign-in could not load'));
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * "Continue with Google" for end users only (U-11). The server verifies the
 * ID token; shop accounts get OTP_LOGIN_REQUIRED. Hidden without a client ID.
 */
export function GoogleButton({ onDone }: { onDone: (r: AuthResult) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!env.googleClientId) return;
    let alive = true;
    loadGis()
      .then(() => {
        if (!alive || !el.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: env.googleClientId!,
          callback: ({ credential }) => {
            setError(null);
            userApi
              // Consent: the button sits under "By continuing you agree to the Terms and Privacy Policy".
              .post<AuthResult>(
                '/auth/google',
                { idToken: credential, consent: true },
                { schema: authResultSchema },
              )
              .then((r) => {
                userApi.session.set(r);
                done.current(r);
              })
              .catch((e: unknown) => setError(errorMessage(e)));
          },
        });
        window.google.accounts.id.renderButton(el.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 320,
        });
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  if (!env.googleClientId) return null;
  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={el} className="min-h-11" />
      <p className="text-muted text-center text-xs">
        By continuing with Google you agree to the Terms and Privacy Policy.
      </p>
      {error && <Notice tone="danger">{error}</Notice>}
    </div>
  );
}
