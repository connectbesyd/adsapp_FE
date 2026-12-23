'use client';

import { type Profile, profileSchema } from '@adsapp/shared';
import { Sheet, Spinner } from '@adsapp/ui';
import { useQueryClient } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { userApi } from '@/lib/api';
import { useClearCacheOnSessionChange, useUserSession } from '@/lib/session';

const Loading = () => (
  <div className="flex min-h-48 items-center justify-center">
    <Spinner />
  </div>
);
/** This provider is on every page: the forms (and their form library) load when a sheet opens. */
const LoginFlow = dynamic(() => import('./login-flow').then((m) => m.LoginFlow), { ssr: false, loading: Loading });
const VerifyPhoneFlow = dynamic(() => import('./verify-phone').then((m) => m.VerifyPhoneFlow), { ssr: false, loading: Loading });

interface LoginGate {
  /**
   * Run `action` now if logged in; otherwise open the login sheet and run it
   * after a successful login, on the same screen (U-11).
   */
  requireLogin: (action?: () => void, reason?: string) => void;
  openLogin: (reason?: string) => void;
  /**
   * Ordering, booking an appointment, posting an event and claiming a coupon need a phone
   * verified by a WhatsApp code (the server answers PHONE_NOT_VERIFIED
   * otherwise). Resolves true at once when the logged-in account has one;
   * otherwise opens the "Verify your mobile number" sheet and resolves true
   * once it is verified, false if the sheet is closed. `recheck` skips the
   * cached profile (after the server said PHONE_NOT_VERIFIED).
   */
  verifiedPhone: (reason?: string, opts?: { recheck?: boolean }) => Promise<boolean>;
}

const Ctx = createContext<LoginGate | null>(null);

export function LoginGateProvider({ children }: { children: ReactNode }) {
  const session = useUserSession();
  const qc = useQueryClient();
  useClearCacheOnSessionChange();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | undefined>();
  const pending = useRef<(() => void) | null>(null);

  const openLogin = useCallback((why?: string) => {
    setReason(why);
    setOpen(true);
  }, []);

  // A tap while the boot refresh is still running (status 'unknown') waits
  // for it: a logged-in user's action runs once the session is back, and only
  // a real guest gets the login sheet (test report T-1).
  const waiting = useRef<{ action?: () => void; why?: string } | null>(null);

  const requireLogin = useCallback(
    (action?: () => void, why?: string) => {
      if (session.status === 'authenticated') {
        action?.();
        return;
      }
      if (session.status === 'unknown') {
        waiting.current = { action, why };
        return;
      }
      pending.current = action ?? null;
      openLogin(why);
    },
    [session.status, openLogin],
  );

  useEffect(() => {
    const w = waiting.current;
    if (!w || session.status === 'unknown') return;
    waiting.current = null;
    if (session.status === 'authenticated') {
      w.action?.();
    } else {
      pending.current = w.action ?? null;
      openLogin(w.why);
    }
  }, [session.status, openLogin]);

  function close() {
    pending.current = null;
    setOpen(false);
  }

  // ─── Verified phone ───────────────────────────────────────────────
  const [phoneReason, setPhoneReason] = useState<string | null>(null);
  const phoneDone = useRef<((ok: boolean) => void) | null>(null);

  const verifiedPhone = useCallback(
    async (why?: string, opts?: { recheck?: boolean }) => {
      const uid = userApi.session.get().user?.id;
      if (!uid) return false;
      const cached = qc.getQueryData<Profile>(['profile', uid]);
      if (cached?.phoneVerified && !opts?.recheck) return true;
      try {
        const fresh = await userApi.get<Profile>('/me/profile', { schema: profileSchema });
        qc.setQueryData(['profile', fresh.id], fresh);
        if (fresh.phoneVerified) return true;
      } catch {
        // Can't tell: ask, and let the server decide on the retry.
      }
      phoneDone.current?.(false);
      return new Promise<boolean>((resolve) => {
        phoneDone.current = resolve;
        setPhoneReason(why ?? 'Orders, appointment bookings and events need a verified mobile number.');
      });
    },
    [qc],
  );

  function finishPhone(ok: boolean) {
    phoneDone.current?.(ok);
    phoneDone.current = null;
    setPhoneReason(null);
  }

  return (
    <Ctx.Provider value={{ requireLogin, openLogin, verifiedPhone }}>
      {children}
      <Sheet
        open={open}
        onClose={close}
        title="Log in to Adsapp"
        description={reason ?? 'Browse freely. Log in to follow shops, get coupons and order.'}
        size="sm"
      >
        <LoginFlow
          onDone={() => {
            const next = pending.current;
            pending.current = null;
            setOpen(false);
            next?.();
          }}
        />
      </Sheet>
      <Sheet
        open={phoneReason !== null}
        onClose={() => finishPhone(false)}
        title="Verify your mobile number"
        description={phoneReason ?? undefined}
        size="sm"
      >
        {phoneReason !== null && <VerifyPhoneFlow onDone={() => finishPhone(true)} />}
      </Sheet>
    </Ctx.Provider>
  );
}

export function useLoginGate(): LoginGate {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useLoginGate needs LoginGateProvider');
  return ctx;
}
