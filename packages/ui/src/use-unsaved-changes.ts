'use client';

import { useEffect } from 'react';

export const LEAVE_MESSAGE = 'Leave without saving? Your changes will be lost.';

/**
 * While `dirty`, warns before the person loses unsaved edits: reloading or
 * closing the tab (the browser's own prompt) and tapping a link inside the app
 * (asked here first; Next's links have no hook to stop a navigation). Leaving
 * in code after a save (`router.push`) is never stopped, and nor is the
 * browser's Back button, which can't be held without breaking history.
 */
export function useUnsavedChangesWarning(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    // Capture phase on the document runs before React's own click handlers
    // (and so before Next's <Link>), so cancelling here stops the navigation.
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]');
      if (!(a instanceof HTMLAnchorElement) || a.target === '_blank' || a.hasAttribute('download')) return;
      const to = new URL(a.href, window.location.href);
      if (to.origin !== window.location.origin) return;
      if (to.pathname === window.location.pathname && to.search === window.location.search) return;
      if (!window.confirm(LEAVE_MESSAGE)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', click, true);
    };
  }, [dirty]);
}
