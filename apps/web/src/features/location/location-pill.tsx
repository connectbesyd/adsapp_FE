'use client';

import { cn, Skeleton } from '@adsapp/ui';
import { ChevronDown, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useBrowseLocation } from '@/lib/location';
import { LocationSheet } from './location-sheet';

/** "📍 Palazhi, Kozhikode ⌄" from the prototype header. */
export function LocationPill({ className, compact }: { className?: string; compact?: boolean }) {
  const { location, radiusKm, ready } = useBrowseLocation();
  const [open, setOpen] = useState(false);
  const label = !ready ? 'Loading' : location ? location.label : 'Set your location';
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn('flex min-h-11 min-w-0 items-center gap-2.5 rounded-full pr-2 text-left', className)}
        aria-label={`Location: ${label}, within ${radiusKm} km. Change`}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
          <MapPin className="size-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          {ready ? (
            <span className={cn('truncate font-semibold text-ink', compact ? 'text-[15px]' : 'text-[17px]')}>{label}</span>
          ) : (
            <Skeleton className="my-0.5 h-4 w-28" />
          )}
          <span className="text-xs text-muted">Within {radiusKm} km</span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden />
      </button>
      <LocationSheet open={open} onClose={() => setOpen(false)} onReopen={() => setOpen(true)} />
    </>
  );
}
