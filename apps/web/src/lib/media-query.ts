'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** Tailwind's `md`, `lg` and `xl`. Below `md` is the phone layout. */
export const MD = '(min-width: 48rem)';
export const LG = '(min-width: 64rem)';
export const XL = '(min-width: 80rem)';

/**
 * Whether the screen matches now; false on the server and the first render. For work a phone
 * should skip (requests for a column it never shows), not for styling: CSS does that.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', onChange);
      return () => m.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
