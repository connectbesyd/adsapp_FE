'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';

/** "Sound for new orders" (S-11), remembered on this device. */
const KEY = 'adsapp.shop.sound';
const listeners = new Set<() => void>();
export const soundStore = {
  get: () => (typeof window === 'undefined' ? true : window.localStorage.getItem(KEY) !== 'off'),
  set(on: boolean) {
    window.localStorage.setItem(KEY, on ? 'on' : 'off');
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
export function useSoundOn(): boolean {
  return useSyncExternalStore(soundStore.subscribe, soundStore.get, () => true);
}

/** A short two-tone chime with WebAudio (no audio file to ship). */
function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.18 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.32);
    });
    window.setTimeout(() => void ctx.close(), 1000);
  } catch {
    // Browsers block audio until the page has been tapped once; the badge still shows.
  }
}

/** Plays the chime when the server's count of new orders goes up. */
export function useOrderChime(placed: number | undefined) {
  const on = useSoundOn();
  const last = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (placed === undefined) return;
    if (on && last.current !== undefined && placed > last.current) chime();
    last.current = placed;
  }, [placed, on]);
}
