'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { MASCOT_FULL, MASCOT_HEAD } from '@/components/mascot';
import { useBrowseLocation } from '@/lib/location';
import { guideStore, useGuide } from './guide-store';

const Guide = dynamic(() => import('./guide').then((m) => m.Guide), { ssr: false });

/** Home gets a moment to show itself first; then the question, once they aren't busy. */
const ASK_AFTER_MS = 1500;

/** They are already doing something: a sheet or menu is open, or they are typing. */
function busy(): boolean {
  return (
    document.hidden ||
    !!document.querySelector('dialog[open], [aria-expanded="true"]') ||
    !!document.activeElement?.matches('input, textarea, select')
  );
}

/**
 * Mounted once in the customer app. Asks first-time visitors "Need a hand?" on Home only: people
 * who came for one shop (its QR code or a shared link) are left alone until they get to Home.
 * The guide itself and its picture are downloaded only for those who see it.
 */
export function GuideHost() {
  const home = usePathname() === '/';
  const { ready } = useBrowseLocation();
  const { phase } = useGuide();

  useEffect(() => {
    if (!home || !ready || guideStore.answered()) return;
    for (const src of [MASCOT_FULL, MASCOT_HEAD]) new Image().src = src;
    const timer = window.setInterval(() => {
      if (busy()) return;
      window.clearInterval(timer);
      if (guideStore.get().phase === 'off') guideStore.ask();
    }, ASK_AFTER_MS);
    return () => window.clearInterval(timer);
  }, [home, ready]);

  // Everything it points at is on Home: gone from there (the back button), it stops.
  const wasHome = useRef(home);
  useEffect(() => {
    if (wasHome.current && !home) guideStore.leave();
    wasHome.current = home;
  }, [home]);

  return home && phase !== 'off' ? <Guide /> : null;
}
