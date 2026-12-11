'use client';

import { isApiError } from '@adsapp/api';
import { Button, Sheet } from '@adsapp/ui';
import { useState, useSyncExternalStore } from 'react';
import { Turnstile } from './turnstile';

/**
 * The "confirm you're human" step for public code sends (audit SEC-2). Many
 * people in India share one IPv4 address (CGNAT), so after many sends from a
 * network the API answers CAPTCHA_REQUIRED { siteKey }. `withCaptcha` then
 * shows Cloudflare Turnstile and sends the same request again with the token.
 * The server checks the token; nothing is decided here.
 */
interface Pending {
  siteKey: string;
  attempt: number;
  resolve: (token: string) => void;
  reject: (e: unknown) => void;
}

let pending: Pending | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function askForToken(siteKey: string, attempt: number): Promise<string> {
  return new Promise((resolve, reject) => {
    pending?.reject(new DOMException('Replaced', 'AbortError'));
    pending = { siteKey, attempt, resolve, reject };
    emit();
  });
}

/**
 * Runs `send`; on CAPTCHA_REQUIRED asks for the check and runs it again with
 * the token (a token works once, so a second CAPTCHA_REQUIRED asks again).
 */
export async function withCaptcha<T>(send: (captchaToken?: string) => Promise<T>): Promise<T> {
  let token: string | undefined;
  for (let attempt = 0; ; attempt++) {
    try {
      return await send(token);
    } catch (e) {
      const siteKey = isApiError(e, 'CAPTCHA_REQUIRED') ? e.detail<string>('siteKey') : undefined;
      if (!siteKey || attempt >= 3) throw e;
      // Closing the check gives back the server's CAPTCHA_REQUIRED for the form to show.
      token = await askForToken(siteKey, attempt).catch(() => {
        throw e;
      });
    }
  }
}

function usePending() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => pending,
    () => null,
  );
}

/** Mounted once in the app's providers. */
export function CaptchaHost() {
  const p = usePending();
  const [token, setToken] = useState<string | null>(null);

  /** A token sends the request again; null (closed) gives up quietly. */
  function finish(solved: string | null) {
    const cur = pending;
    pending = null;
    setToken(null);
    emit();
    if (solved) cur?.resolve(solved);
    else cur?.reject(new DOMException('Check closed', 'AbortError'));
  }

  return (
    <Sheet open={!!p} onClose={() => finish(null)} title="Confirm you're human" description="Many codes were sent from your network. This quick check keeps your login safe." size="sm">
      {p && (
        <div className="flex flex-col gap-4">
          <Turnstile key={`${p.siteKey}-${p.attempt}`} siteKey={p.siteKey} onToken={setToken} />
          <Button size="lg" block disabled={!token} onClick={() => finish(token)}>
            Continue
          </Button>
        </div>
      )}
    </Sheet>
  );
}
