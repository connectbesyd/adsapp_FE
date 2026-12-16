'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Paths visited in this tab since the app loaded, so a back button knows
 * whether "back" stays inside Adsapp. Going back to the page before the
 * last one is read as a back step and pops instead of pushing.
 */
const stack: string[] = [];

export function useTrackNavigation() {
  const pathname = usePathname();
  useEffect(() => {
    if (stack.at(-1) === pathname) return;
    if (stack.at(-2) === pathname) stack.pop();
    else stack.push(pathname);
  }, [pathname]);
}

/** There is an earlier Adsapp page in this tab's history. */
export function canGoBackInApp(): boolean {
  return stack.length > 1;
}
