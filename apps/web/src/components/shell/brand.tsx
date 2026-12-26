'use client';

import { cn, Logo } from '@adsapp/ui';
import Link from 'next/link';
import { scrollTopIfHere } from './scroll-top';

/** The logo, linking home. `small` is for the phone's bars (115 px wide; the logo's least is 96). */
export function Brand({
  className,
  href = '/',
  small,
}: {
  className?: string;
  href?: string;
  small?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={(e) => scrollTopIfHere(e, href)}
      className={cn('flex min-h-11 items-center', className)}
      aria-label="Adsapp home"
    >
      <Logo className={small ? 'h-7' : 'h-8'} />
    </Link>
  );
}
