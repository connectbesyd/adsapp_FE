'use client';

import { useEffect, useState } from 'react';

const INPUT = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/**
 * Polling stops after this long without a click, key or scroll. The API logs
 * an admin out after an idle hour (ADMIN_IDLE_TIMEOUT), but every poll
 * refreshed the session, so a panel left open on a desk never timed out.
 */
export const POLL_IDLE_MS = 10 * 60_000;

/** True once `ms` have passed without a click, tap, key or scroll; false again on the next one. */
export function useIdle(ms: number): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer = window.setTimeout(() => setIdle(true), ms);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), ms);
    };
    INPUT.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      INPUT.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [ms]);
  return idle;
}
