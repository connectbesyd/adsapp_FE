'use client';

import { cn } from '@adsapp/ui';
import Link from 'next/link';
import { scrollTopIfHere } from './scroll-top';

/** Wordmark from the prototype: blue square + "Adsapp". Final logo comes from the company (PRD §10). */
export function Brand({ className, href = '/' }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      onClick={(e) => scrollTopIfHere(e, href)}
      className={cn('flex items-center gap-2.5', className)}
      aria-label="Adsapp home"
    >
      <span className="bg-primary flex size-9 items-center justify-center rounded-[9px]">
        <span className="size-3.5 rounded-[3px] bg-white/90" />
      </span>
      <span className="text-ink text-[26px] font-semibold tracking-tight">
        Ads<span className="font-normal">app</span>
      </span>
    </Link>
  );
}
