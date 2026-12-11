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

/**
 * When the paper moves, in seconds from the dispenser opening: the 0.3 s
 * delay plus the moving stretches of the `print` keyframes (1.6 s, see
 * globals.css). Keep the two in step.
 */
export const PRINT_FEEDS: [number, number][] = [
  [0.3, 0.524],
  [0.652, 0.908],
  [1.036, 1.324],
  [1.436, 1.74],
];

/** A short mechanical tick: a click of noise and a small knock under it. */
function tick(ac: BaseAudioContext, out: AudioNode, noise: AudioBuffer, t: number, level: number) {
  const n = ac.createBufferSource();
  n.buffer = noise;
  const hp = ac.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.value = 2600;
  hp.Q.value = 1.2;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.001);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
  n.connect(hp).connect(g).connect(out);
  n.start(t, Math.random() * 0.5, 0.04);
  const k = ac.createOscillator();
  k.frequency.setValueAtTime(520, t);
  k.frequency.exponentialRampToValueAtTime(180, t + 0.03);
  const kg = ac.createGain();
  kg.gain.setValueAtTime(0, t);
  kg.gain.linearRampToValueAtTime(level * 0.6, t + 0.002);
  kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
  k.connect(kg).connect(out);
  k.start(t);
  k.stop(t + 0.06);
}

/**
 * The mechanism's rattle (1 s, looped): ~`rate` tiny clicks a second at
 * uneven spacing, each a 1 ms burst of noise, so it reads as gears and paper
 * moving rather than a pitched buzz (even spacing sounds like an error tone).
 */
export function makeSteps(ac: BaseAudioContext, rate = 240): AudioBuffer {
  const sr = ac.sampleRate;
  const buffer = ac.createBuffer(1, sr, sr);
  const data = buffer.getChannelData(0);
  const tau = 0.0009 * sr;
  let at = 0;
  while (at < data.length) {
    at += Math.round((sr / rate) * (0.55 + Math.random() * 0.9));
    const amp = 0.35 + Math.random() * 0.65;
    for (let k = 0; k < tau * 5 && at + k < data.length; k++) {
      data[at + k] = data[at + k]! + amp * Math.exp(-k / tau) * (Math.random() * 2 - 1);
    }
  }
  return buffer;
}

/**
 * A small receipt printer: the slot clacks open, then for each paper feed the
 * mechanism rattles (spinning up) with paper hiss, and a
 * last tick when the ticket stops. Returns `stop()`, which fades it out
 * (sound turned off, or the sheet closed mid-print).
 */
export function playPrint(
  ac: BaseAudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  steps: AudioBuffer,
  at = ac.currentTime,
): () => void {
  const bus = ac.createGain();
  bus.connect(out);
  tick(ac, bus, noise, at + 0.02, 0.3);

  // One motor run for the whole print: full while the paper moves, dipping
  // (not stopping) in the pauses; hard stops read as a glitch.
  const first = at + PRINT_FEEDS[0]![0];
  const last = at + PRINT_FEEDS[PRINT_FEEDS.length - 1]![1];
  const rattle = ac.createBufferSource();
  rattle.buffer = steps;
  rattle.loop = true;
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 2400;
  band.Q.value = 0.7;
  const rg = ac.createGain();
  rattle.connect(band).connect(rg).connect(bus);
  const paper = ac.createBufferSource();
  paper.buffer = noise;
  paper.loop = true;
  const pf = ac.createBiquadFilter();
  pf.type = 'bandpass';
  pf.frequency.value = 4200;
  pf.Q.value = 0.8;
  const pg = ac.createGain();
  paper.connect(pf).connect(pg).connect(bus);

  rg.gain.setValueAtTime(0, first);
  pg.gain.setValueAtTime(0, first);
  rattle.playbackRate.setValueAtTime(0.6, first);
  for (const [a0, b0] of PRINT_FEEDS) {
    const t0 = at + a0;
    const t1 = at + b0;
    rg.gain.linearRampToValueAtTime(0.75, t0 + 0.04);
    rattle.playbackRate.linearRampToValueAtTime(1, t0 + 0.06);
    pg.gain.linearRampToValueAtTime(0.06, t0 + 0.04);
    rg.gain.setValueAtTime(0.75, t1 - 0.04);
    pg.gain.setValueAtTime(0.06, t1 - 0.04);
    rg.gain.linearRampToValueAtTime(0.22, t1);
    rattle.playbackRate.linearRampToValueAtTime(0.7, t1 + 0.04);
    pg.gain.linearRampToValueAtTime(0, t1);
  }
  rg.gain.linearRampToValueAtTime(0, last + 0.06);
  rattle.start(first, Math.random() * 0.5);
  paper.start(first, Math.random() * 0.5);
  rattle.stop(last + 0.1);
  paper.stop(last + 0.1);
  tick(ac, bus, noise, at + PRINT_FEEDS[PRINT_FEEDS.length - 1]![1] + 0.12, 0.2);

  return () => {
    const t = ac.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(0, t, 0.03);
  };
}
