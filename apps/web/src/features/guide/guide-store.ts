'use client';

import { useSyncExternalStore } from 'react';

/**
 * The mascot's guide (26 Dec 2026): it asks a first-time visitor "Need a hand?" and shows them
 * round. The answer is remembered on this device only, like the browsing location, so guests get
 * it too and nobody is asked twice.
 */
const KEY = 'adsapp.guide';

export interface GuideState {
  /** asking = "Need a hand?"; touring = pointing things out. */
  phase: 'off' | 'asking' | 'touring';
  /** The guide wants the phone's + menu open, to point at what is in it. */
  menu: boolean;
}

const OFF: GuideState = { phase: 'off', menu: false };
let state = OFF;
/** Also kept in memory, for when the device can't store it. */
let done = false;
const listeners = new Set<() => void>();

function set(next: GuideState) {
  state = next;
  listeners.forEach((l) => l());
}

export const guideStore = {
  get: () => state,
  /** Someone on this device already said yes or no. Without storage we can't know, so don't ask. */
  answered(): boolean {
    try {
      return done || window.localStorage.getItem(KEY) !== null;
    } catch {
      return true;
    }
  },
  ask: () => set({ phase: 'asking', menu: false }),
  /** "Yes", or "Show me around" in the menu. */
  start() {
    remember();
    set({ phase: 'touring', menu: false });
  },
  /** "No, thanks", closed, or finished. */
  finish() {
    remember();
    set(OFF);
  },
  /** Off the screen without an answer (they went to another page): ask again next time. */
  leave: () => set(OFF),
  setMenu(menu: boolean) {
    if (state.menu !== menu) set({ ...state, menu });
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

function remember() {
  done = true;
  try {
    window.localStorage.setItem(KEY, 'done');
  } catch {
    // Storage full or blocked: `done` covers this visit.
  }
}

export function useGuide(): GuideState {
  return useSyncExternalStore(guideStore.subscribe, guideStore.get, () => OFF);
}
