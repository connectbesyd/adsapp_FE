'use client';

import { Sheet } from '@adsapp/ui';
import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from 'react';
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

  const requireLogin = useCallback(
    (action?: () => void, why?: string) => {
      if (session.status === 'authenticated') {
        action?.();
        return;
      }
      pending.current = action ?? null;
      openLogin(why);
    },
    [session.status, openLogin],
  );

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
