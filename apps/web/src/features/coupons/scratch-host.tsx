'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { useScratchCurrent } from './scratch-store';

const ScratchSheet = dynamic(() => import('./scratch-sheet').then((m) => m.ScratchSheet), {
  ssr: false,
});

/**
 * Mounted once in Providers, on every page: the sheet with its card, foil, QR code and confetti
 * is downloaded with the first claimed coupon, then stays so that closing animates.
 */
export function ScratchHost() {
  const coupon = useScratchCurrent();
  const [used, setUsed] = useState(false);
  if (coupon && !used) setUsed(true);
  return used ? <ScratchSheet /> : null;
}
