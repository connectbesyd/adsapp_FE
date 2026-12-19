import { type CouponDesign } from '@adsapp/shared';

/**
 * The foil over a scratch card, one per coupon template: it should look like
 * part of the same coupon, not a grey sticker on top of another card.
 */
export interface CoverPalette {
  /** Foil gradient, top-left to bottom-right. */
  stops: string[];
  /** Diagonal sheen lines. */
  sheen: string;
  /** Small sparkles on the foil. */
  sparkle: string;
  /** Colour of the label drawn over the foil (HTML, see ScratchCard). */
  ink: 'light' | 'dark';
  /** Foil flakes while scratching and the confetti on reveal. */
  confetti: string[];
}

export const COVERS: Record<CouponDesign, CoverPalette> = {
  classic: {
    stops: ['#2f55f0', '#5b7cff', '#7b3bf5', '#5a2bd0'],
    sheen: 'rgba(255,255,255,0.10)',
    sparkle: 'rgba(255,255,255,0.75)',
    ink: 'light',
    confetti: ['#3862fd', '#7b3bf5', '#ff00b3', '#ffd23f', '#22c55e', '#ffffff'],
  },
  festive: {
    stops: ['#ff7a18', '#ff3d6e', '#c81d77', '#8f1259'],
    sheen: 'rgba(255,224,138,0.16)',
    sparkle: 'rgba(255,224,138,0.95)',
    ink: 'light',
    confetti: ['#ffe08a', '#ff7a18', '#ff3d6e', '#c81d77', '#ffffff', '#3862fd'],
  },
  paper: {
    stops: ['#cdb48a', '#efe2c8', '#d9c3a0', '#b89a6b'],
    sheen: 'rgba(255,255,255,0.28)',
    sparkle: 'rgba(90,60,20,0.35)',
    ink: 'dark',
    confetti: ['#111111', '#3862fd', '#ff00b3', '#ffd23f', '#22c55e', '#e11d48'],
  },
  gold: {
    stops: ['#9c6f1f', '#e7bd5c', '#fff1c1', '#c9973a', '#8a5f17'],
    sheen: 'rgba(255,255,255,0.22)',
    sparkle: 'rgba(255,255,255,0.9)',
    ink: 'dark',
    confetti: ['#e7bd5c', '#fff1c1', '#c9973a', '#0f1b3d', '#22356e', '#ffffff'],
  },
  neon: {
    stops: ['#0b0b10', '#2a1238', '#1a1023', '#0b0b10'],
    sheen: 'rgba(255,0,179,0.12)',
    sparkle: 'rgba(212,255,58,0.9)',
    ink: 'light',
    confetti: ['#ff00b3', '#d4ff3a', '#3ae0ff', '#ffffff', '#7b3bf5'],
  },
};

/**
 * The plain foil of the claim sheet's card (19 Dec 2026): light grey with
 * white diagonal stripes, so the coupon around it stays the eye-catcher.
 * `stops` colour the flakes; drawn by paintStripes.
 */
export const PLAIN_COVER: CoverPalette = {
  stops: ['#c3c8d2', '#dde0e6', '#aeb4c0'],
  sheen: 'rgba(255,255,255,0.55)',
  sparkle: 'transparent',
  ink: 'dark',
  confetti: [],
};

/** Paints the plain foil at `width` × `height` CSS pixels (the context is already scaled). */
export function paintStripes(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#dde0e6';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = PLAIN_COVER.sheen;
  ctx.lineWidth = 9;
  for (let x = -height; x < width + height; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height, height);
    ctx.stroke();
  }
}

/** The same sparkles every time for a card (seeded), so a resize doesn't reshuffle them. */
function seeded(seed: number) {
  let s = seed || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

/** Paints the foil at `width` × `height` CSS pixels (the context is already scaled). */
export function paintCover(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  p: CoverPalette,
  seed = 7,
): void {
  ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createLinearGradient(0, 0, width, height);
  p.stops.forEach((c, i) => g.addColorStop(i / (p.stops.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  // Soft glow, like light on foil.
  const glow = ctx.createRadialGradient(
    width * 0.3,
    height * 0.25,
    0,
    width * 0.3,
    height * 0.25,
    Math.max(width, height) * 0.7,
  );
  glow.addColorStop(0, 'rgba(255,255,255,0.22)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = p.sheen;
  ctx.lineWidth = 6;
  for (let x = -height; x < width; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, height);
    ctx.lineTo(x + height, 0);
    ctx.stroke();
  }

  const rand = seeded(seed);
  ctx.fillStyle = p.sparkle;
  const count = Math.round((width * height) / 2600);
  for (let i = 0; i < count; i++) {
    const r = rand() < 0.15 ? 4 + rand() * 3 : 1 + rand() * 1.8;
    star(ctx, rand() * width, rand() * height, r);
  }
}

/** Share of the foil already scratched off (transparent), sampled on a 12 px grid. */
export function clearedShare(c: HTMLCanvasElement | null): number {
  const ctx = c?.getContext('2d');
  if (!c || !ctx) return 0;
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  const step = 12;
  let clear = 0;
  let total = 0;
  for (let y = 0; y < c.height; y += step) {
    for (let x = 0; x < c.width; x += step) {
      total++;
      if (data[(y * c.width + x) * 4 + 3]! < 128) clear++;
    }
  }
  return total ? clear / total : 0;
}
