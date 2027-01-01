'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Paths visited in this tab, so a back button knows whether "back" stays inside Adsapp. Going
 * back to the page before the last one is read as a back step and pops instead of pushing.
 * Kept over a refresh (sessionStorage), like the browser's own history.
 */
const stack: string[] = [];
const KEY = 'adsapp.pages';
let replacing = false;

/** Call when the next page takes this one's place (`router.replace`, `<Link replace>`). */
export function replacesPage(): void {
  replacing = true;
}

/** After a refresh the browser still has the earlier pages: so do we. A page opened anew has none. */
function restore(pathname: string): void {
  try {
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (entry?.type !== 'reload') return;
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    if (Array.isArray(saved) && saved.at(-1) === pathname) stack.push(...(saved as string[]));
  } catch {
    // No storage (private window) or an old browser: start from this page.
  }
}

/** The path now showing. Exported for its test. */
export function trackPage(pathname: string): void {
  if (stack.length === 0) restore(pathname);
  if (replacing) stack.pop();
  replacing = false;
  if (stack.at(-1) !== pathname) {
    if (stack.at(-2) === pathname) stack.pop();
    else stack.push(pathname);
  }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(stack.slice(-50)));
  } catch {
    // As above: Back still works until a refresh.
  }
}

export function useTrackNavigation() {
  const pathname = usePathname();
  useEffect(() => trackPage(pathname), [pathname]);
}

/** There is an earlier Adsapp page in this tab's history. */
export function canGoBackInApp(): boolean {
  return stack.length > 1;
}
