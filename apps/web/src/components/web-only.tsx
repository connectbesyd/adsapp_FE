'use client';

import Link from 'next/link';
import { type ReactNode } from 'react';
import { useCanBuy } from '@/lib/native';

/**
 * Prices and buying, on the website only (see `useCanBuy`). In the phone app it is hidden from
 * the first paint by CSS (`data-phone-app`, globals.css), then not rendered at all.
 */
export function WebOnly({ children }: { children: ReactNode }) {
  return useCanBuy() ? <div className="web-only contents">{children}</div> : null;
}

/** A link to the packages page ("See packages", "Upgrade"). Nothing in the phone app. */
export function PackagesLink({ className, children }: { className?: string; children: ReactNode }) {
  if (!useCanBuy()) return null;
  return (
    <Link href="/shop/billing" className={className}>
      {children}
    </Link>
  );
}
