'use client';

import { makeNoise, playReveal } from './scratch-synth';

/**
 * Live player for the coupon reveal sound (see scratch-synth.ts), muted when
 * the user's sound choice in this browser is off. One AudioContext for the
 * page, made on the first touch of the foil (a user gesture, as browsers require).
 */
const KEY = 'adsapp:sound';

interface Rig {
  ac: AudioContext;
  out: GainNode;
  noise: AudioBuffer;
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
      rig = { ac, out, noise: makeNoise(ac) };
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

/** Wakes the audio inside a user gesture (iOS needs this on touch end too). */
export function unlockSound(): void {
  if (soundOn()) getRig();
}

export function playRevealSound(): void {
  if (!soundOn()) return;
  const r = getRig();
  if (r) playReveal(r.ac, r.out, r.noise);
}

