'use client';

import { Sheet } from '@adsapp/ui';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useUserSession } from '@/lib/session';
import { LoginFlow } from './login-flow';

interface LoginGate {
  /**
   * Run `action` now if logged in; otherwise open the login sheet and run it
   * after a successful login, on the same screen (U-11).
   */
  requireLogin: (action?: () => void, reason?: string) => void;
  openLogin: (reason?: string) => void;
}

const Ctx = createContext<LoginGate | null>(null);

export function LoginGateProvider({ children }: { children: ReactNode }) {
  const session = useUserSession();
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

  return (
    <Ctx.Provider value={{ requireLogin, openLogin }}>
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
    </Ctx.Provider>
  );
}

export function useLoginGate(): LoginGate {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useLoginGate needs LoginGateProvider');
  return ctx;
}
