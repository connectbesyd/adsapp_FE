'use client';

import { useSyncExternalStore } from 'react';
import { makeNoise, makeSteps, playPrint, playReveal } from './scratch-synth';

/**
 * Live player for the coupon sounds (see scratch-synth.ts): the dispenser
 * printing and the reveal; and the
 * user's sound on/off choice, kept in this browser. One AudioContext for the
 * page, made on the first touch of the foil (a user gesture, as browsers require).
 */
const KEY = 'adsapp:sound';
const listeners = new Set<() => void>();

interface Rig {
  ac: AudioContext;
  out: GainNode;
  noise: AudioBuffer;
  steps: AudioBuffer;
}
let rig: Rig | null = null;

function getRig(): Rig | null {
  if (typeof window === 'undefined') return null;
  if (!rig) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      const ac = new AC();
      const out = ac.createGain();
      out.gain.value = 0.8;
      out.connect(ac.destination);
      rig = { ac, out, noise: makeNoise(ac), steps: makeSteps(ac) };
    } catch {
      return null;
    }
  }
  if (rig.ac.state === 'suspended') void rig.ac.resume().catch(() => {});
  return rig;
}

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
}

/** The sound choice, live across cards and tabs. On by default. */
export function useSoundOn(): boolean {
  return useSyncExternalStore(subscribe, soundOn, () => true);
}

/** Wakes the audio inside a user gesture (iOS needs this on touch end too). */
export function unlockSound(): void {
  if (soundOn()) getRig();
}

export function playRevealSound(): void {
  if (!soundOn()) return;
  const r = getRig();
  if (r) playReveal(r.ac, r.out, r.noise);
}

/** The dispenser printing; returns a stop for when sound is turned off or the sheet closes. */
export function playPrintSound(): (() => void) | null {
  if (!soundOn()) return null;
  const r = getRig();
  return r ? playPrint(r.ac, r.out, r.noise, r.steps) : null;
}
