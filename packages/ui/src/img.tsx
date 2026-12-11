'use client';

import { type ImgHTMLAttributes, type ReactNode, useState } from 'react';
import { cn } from './cn';

/**
 * An image that steps aside when it fails to load (missing file, CDN down):
 * renders `fallback`, or an empty tinted box with the same classes.
 *
 * It has no intrinsic size: give every use an `aspect-*` or size class (or
 * width/height) so the layout doesn't shift while it loads (UX P2-8).
 */
export function Img({ fallback, className, alt = '', ...rest }: ImgHTMLAttributes<HTMLImageElement> & { fallback?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed || !rest.src) return <>{fallback ?? <span className={cn('block bg-primary-soft', className)} aria-hidden />}</>;
  // eslint-disable-next-line @next/next/no-img-element -- CDN images; sizes come from the worker
  return <img alt={alt} className={className} loading="lazy" decoding="async" onError={() => setFailed(true)} {...rest} />;
}
