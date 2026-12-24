'use client';

import { useEffect, useState } from 'react';

/**
 * Seconds left until `until` (ms timestamp). Used for OTP resend waits,
 * `retryAfter` locks and the shop's go-live countdown.
 */
export function useCountdown(until: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    let id = 0;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= until) window.clearInterval(id);
    };
    // `now` dates from the first render: catch up at once when `until` is set
    // later, or the first second shows too much (or, for an `until` already
    // past, a number that never goes down).
    const first = window.setTimeout(tick, 0);
    if (until > Date.now()) id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [until]);
  if (!until) return 0;
  return Math.max(0, Math.ceil((until - now) / 1000));
}
