'use client';

import { type WalletCoupon } from '@adsapp/shared';
import { useMemo, useSyncExternalStore } from 'react';

/**
 * Scratch-card state on this device: the coupon just claimed (shown in the
 * scratch sheet) and which claims were already scratched (localStorage, so a
 * code stays revealed in the wallet). Nothing here goes to the server: the
 * code is already the customer's; scratching only reveals it.
 */
const KEY = 'adsapp:scratched';
const MAX_KEPT = 300;

let current: WalletCoupon | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Opens the scratch sheet for a coupon just claimed. */
export function showScratch(coupon: WalletCoupon): void {
  current = coupon;
  emit();
}

export function closeScratch(): void {
  current = null;
  emit();
}

export function useScratchCurrent(): WalletCoupon | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

function readRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? '[]';
  } catch {
    return '[]';
  }
}

export function markScratched(claimId: string): void {
  try {
    const ids = (JSON.parse(readRaw()) as string[]).filter((id) => id !== claimId);
    ids.push(claimId);
    localStorage.setItem(KEY, JSON.stringify(ids.slice(-MAX_KEPT)));
  } catch {
    // Private mode or storage full: the card just asks to be scratched again.
  }
  emit();
}

/**
 * Claim ids scratched on this device. On the server and during hydration
 * nothing counts as scratched, so a code is never shown before the cover.
 */
export function useScratched(): Set<string> {
  const raw = useSyncExternalStore(subscribe, readRaw, () => '[]');
  return useMemo(() => {
    try {
      return new Set(JSON.parse(raw) as string[]);
    } catch {
      return new Set<string>();
    }
  }, [raw]);
}
