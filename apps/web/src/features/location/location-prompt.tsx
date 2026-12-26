'use client';

import { Button, Card } from '@adsapp/ui';
import { MapPinned } from 'lucide-react';
import { useState } from 'react';
import { PageMascot } from '@/features/guide/page-mascot';
import { LocationSheet } from './location-sheet';

/** First visit: no location yet, so nothing to show (U-02). */
export function LocationPrompt() {
  const [open, setOpen] = useState(false);
  return (
    <Card className="flex flex-col items-center gap-4 px-6 py-8 text-center">
      <PageMascot
        instead={
          <span className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
            <MapPinned className="size-8" aria-hidden />
          </span>
        }
      />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-semibold sm:text-2xl">What's on offer near you?</h1>
        <p className="max-w-md text-sm text-muted">
          Share your location or pick an area to see live offers, coupons and shops around you. No
          login needed, and your location stays on this device.
        </p>
      </div>
      <Button size="lg" data-guide="choose-location" onClick={() => setOpen(true)}>
        Choose location
      </Button>
      <LocationSheet open={open} onClose={() => setOpen(false)} onReopen={() => setOpen(true)} />
    </Card>
  );
}
