'use client';

import { useSyncExternalStore } from 'react';

const MINUTE = 60_000;

function subscribe(onChange: () => void): () => void {
  const id = window.setInterval(onChange, 5_000);
  // Timers sleep in a background tab: catch up as soon as it is looked at again.
  document.addEventListener('visibilitychange', onChange);
  return () => {
    window.clearInterval(id);
    document.removeEventListener('visibilitychange', onChange);
  };
}

const read = () => Math.floor(Date.now() / MINUTE) * MINUTE;

/**
 * The current minute (ms timestamp), moving on by itself. Null in the server-rendered page, which
 * can be a minute or more old by the time it is seen.
 */
export function useNowMinute(): number | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
