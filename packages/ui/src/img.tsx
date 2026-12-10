'use client';

import { type ImgHTMLAttributes, type ReactNode, useState } from 'react';
import { cn } from './cn';

/**
 * An image that steps aside when it fails to load (missing file, CDN down):
 * renders `fallback`, or an empty tinted box with the same classes.
 */
export function Img({ fallback, className, alt = '', ...rest }: ImgHTMLAttributes<HTMLImageElement> & { fallback?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed || !rest.src) return <>{fallback ?? <span className={cn('block bg-primary-soft', className)} aria-hidden />}</>;
  // eslint-disable-next-line @next/next/no-img-element -- CDN images; sizes come from the worker
  return <img alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} {...rest} />;
}
