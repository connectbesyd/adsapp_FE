'use client';

import { useLinkStatus } from 'next/link';

/**
 * A thin moving line at the top of the screen while a tapped page is on its way, so a slow
 * connection never looks like a tap that did nothing. Shows after 120 ms: quick pages don't flash it.
 */
export function PendingBar() {
  return (
    <span
      role="status"
      className="nav-pending pointer-events-none fixed inset-x-0 top-0 z-[60] block h-[3px] overflow-hidden"
    >
      <span className="sr-only">Loading</span>
      <span aria-hidden className="bg-primary block h-full w-1/3 rounded-full" />
    </span>
  );
}

/** Put inside a <Link>: shows the line while that link's page loads. */
export function LinkPending() {
  return useLinkStatus().pending ? <PendingBar /> : null;
}
