/**
 * The scratch card's reveal sound, made with Web Audio (no audio files): a
 * party-popper "pap" followed by a short rising glockenspiel-like chime with
 * sparkles. Scratching itself is silent (user's choice, 11 Dec 2026).
 * Pure functions of an audio context, so the same code plays live and can be
 * rendered offline to be measured. No imports on purpose.
 */

/** 1 s of white noise, for the pop. */
export function makeNoise(ac: BaseAudioContext): AudioBuffer {
  const buffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** A party-popper "pap": a bright noise crack with a small low thump under it. */
function pop(ac: BaseAudioContext, out: AudioNode, noise: AudioBuffer, t: number) {
  const n = ac.createBufferSource();
  n.buffer = noise;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1900;
  bp.Q.value = 0.7;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.7, t + 0.0015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  n.connect(bp).connect(g).connect(out);
  n.start(t, 0.1, 0.12);

  const thump = ac.createOscillator();
  thump.type = 'sine';
  thump.frequency.setValueAtTime(220, t);
  thump.frequency.exponentialRampToValueAtTime(70, t + 0.09);
  const tg = ac.createGain();
  tg.gain.setValueAtTime(0, t);
  tg.gain.linearRampToValueAtTime(0.35, t + 0.003);
  tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  thump.connect(tg).connect(out);
  thump.start(t);
  thump.stop(t + 0.15);
}

/** One struck bar: a sine with a soft octave and a glockenspiel-like inharmonic partial. */
function bell(
  ac: BaseAudioContext,
  out: AudioNode,
  freq: number,
  t: number,
  peak: number,
  decay: number,
) {
  const partials: [number, number, number][] = [
    [1, 1, decay],
    [2, 0.22, decay * 0.5],
    [2.76, 0.12, decay * 0.3],
  ];
  for (const [ratio, amp, d] of partials) {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq * ratio;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak * amp, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + d + 0.02);
  }
}

/** Reveal: the pop, then C6–E6–G6–C7 rising, then a few high sparkles. */
export function playReveal(
  ac: BaseAudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  at = ac.currentTime,
): void {
  pop(ac, out, noise, at);
  const notes = [1046.5, 1318.5, 1568, 2093];
  notes.forEach((f, i) => {
    const last = i === notes.length - 1;
    bell(ac, out, f, at + 0.09 + i * 0.065, last ? 0.16 : 0.12, last ? 1.3 : 0.7);
  });
  for (let i = 0; i < 6; i++) {
    const t = at + 0.32 + Math.random() * 0.55;
    bell(ac, out, 3000 + Math.random() * 2200, t, 0.025, 0.12);
  }
}
