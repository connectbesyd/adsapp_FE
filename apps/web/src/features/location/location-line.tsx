'use client';

import { Skeleton } from '@adsapp/ui';
import { ChevronDown, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useBrowseLocation } from '@/lib/location';
import { LocationSheet } from './location-sheet';

/**
 * "📍 Kakkanad · within 3 km ⌄" under a page title (owner's design, 21 Dec 2026). Opens the
 * same location sheet as the app bar's pill, so the place and radius can change from any page.
 */
export function LocationLine() {
  const { location, radiusKm, ready } = useBrowseLocation();
  const [open, setOpen] = useState(false);
  if (!ready) return <Skeleton className="mt-1 h-4 w-40" />;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        // Only as tall as its text, so the title block lines up; the tap area still reaches 44 px.
        className="relative inline-flex h-5 max-w-full items-center gap-1 rounded-sm text-left after:absolute after:inset-x-0 after:-inset-y-3 after:content-['']"
      >
        <span className="sr-only">Location: </span>
        <MapPin className="text-accent-ink size-4 shrink-0" aria-hidden />
        {/* Same type as the feed's location pill (21 Dec 2026): place semibold, radius small grey. */}
        <span className="truncate leading-tight">
          <span className="text-ink text-sm font-semibold">
            {location ? location.label : 'Set your location'}
          </span>
          <span className="text-muted text-xs"> · Within {radiusKm} km</span>
        </span>
        <span className="sr-only">. Change</span>
        <ChevronDown className="text-muted size-4 shrink-0" aria-hidden />
      </button>
      <LocationSheet open={open} onClose={() => setOpen(false)} onReopen={() => setOpen(true)} />
    </>
  );
}
