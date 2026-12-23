import { type MouseEvent } from 'react';
import { BOTTOM_BAR_SCROLL_ATTR } from './use-bottom-bar';

/**
 * For a menu link's onClick (23 Dec 2026): tapping the page you are already on goes back to its
 * top, as in other apps. Next.js itself does nothing for a link to the current address. On the
 * same page with a filter in the address, the link still opens (clearing it) and the page goes up.
 */
export function scrollTopIfHere(e: MouseEvent, href: string) {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const to = new URL(href, window.location.href);
  if (to.pathname !== window.location.pathname) return;
  if (to.search === window.location.search) e.preventDefault();
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
  window.scrollTo({ top: 0, behavior });
  document.querySelector(`[${BOTTOM_BAR_SCROLL_ATTR}]`)?.scrollTo({ top: 0, behavior });
}
