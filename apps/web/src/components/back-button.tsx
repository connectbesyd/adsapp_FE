'use client';

import { cn } from '@adsapp/ui';
import { ChevronLeft } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { canGoBackInApp, replacesPage } from '@/lib/nav-history';

/** Main tabs: no back button there. Events (22 Dec 2026) and Profile (31 Dec 2026) have one. */
const ROOTS = new Set(['/', '/shop', '/shop/orders', '/shop/redeem', '/shop/offers']);

/** Pages a back step can land on when there is no earlier page in this tab. */
const PARENTS = new Set([
  '/appointments', '/business', '/cart', '/creator', '/events', '/events/mine', '/help', '/notifications',
  '/orders', '/profile', '/search', '/shops', '/videos', '/videos/mine', '/wallet',
  '/shop', '/shop/appointments', '/shop/help', '/shop/offers', '/shop/orders',
]);

/** Nearest page above this one: /shop/orders/12 → /shop/orders, /s/x/offers/9 → /s/x. */
export function parentPath(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  while (parts.length > 1) {
    parts.pop();
    const p = `/${parts.join('/')}`;
    if (PARENTS.has(p) || /^\/s\/[^/]+$/.test(p)) return p;
  }
  return pathname.startsWith('/shop') ? '/shop' : '/';
}

/**
 * Back arrow for every inner page: a round grey button, for a white header or card (owner,
 * 30 Dec 2026; until then white, or a plain arrow on phones). Goes to the previous Adsapp page; opened
 * from a link (no earlier page in this tab), it goes to `fallback` or the page above, in place of
 * this one: added after it, the next Back would only return here, round and round (30 Dec 2026).
 */
export function BackButton({
  fallback,
  label = 'Back',
  overlay,
  onCanvas,
  className,
}: {
  fallback?: string;
  label?: string;
  /** Over a photo: a frosted round button. */
  overlay?: boolean;
  /** Straight on the grey page (the shop dashboard's headers): white. */
  onCanvas?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  if (ROOTS.has(pathname)) return null;

  const goBack = () => {
    if (canGoBackInApp()) return router.back();
    replacesPage();
    router.replace(fallback ?? parentPath(pathname));
  };

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={goBack}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full',
        overlay
          ? 'bg-surface/85 hover:bg-surface size-11 backdrop-blur-sm'
          : onCanvas
            ? 'bg-surface hover:bg-subtle size-11'
            : 'bg-canvas hover:bg-canvas-hover size-9 pointer-coarse:size-11',
        className,
      )}
    >
      {/* "<" chevron (22 Dec 2026, was an arrow). */}
      <ChevronLeft className={overlay || onCanvas ? 'size-6' : 'size-5'} aria-hidden />
    </button>
  );
}
