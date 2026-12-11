/**
 * A small confetti burst for the scratch-card reveal (no library): a canvas
 * over the whole screen for ~2.5 s, pieces shot from one or more points,
 * with gravity, air drag, spin and a paper-like flutter. Does nothing when
 * the user prefers reduced motion.
 */
export interface ConfettiOrigin {
  /** Screen position, CSS pixels. */
  x: number;
  y: number;
  /** Direction in degrees: 0 = right, 90 = up, 180 = left. */
  angle: number;
  /** How wide the cone is, degrees. */
  spread?: number;
  count?: number;
}

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  shape: 'rect' | 'circle' | 'ribbon';
  spin: number;
  rotation: number;
  flutter: number;
  life: number;
}

const GRAVITY = 0.32;
const DRAG = 0.986;
const MAX_MS = 2800;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}

/**
 * A phone with little memory or few cores (low-tier Android): effects use
 * fewer pieces and a lighter canvas there. Unknown counts as capable.
 */
export function lowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (mem !== undefined && mem <= 3) || (navigator.hardwareConcurrency ?? 8) <= 4;
}

export function burstConfetti(origins: ConfettiOrigin[], colors: string[]): void {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  // A popover sits in the browser's top layer, above an open <dialog> (the
  // scratch sheet), which a z-index never can. Older browsers: body + z-index.
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    maxWidth: 'none',
    maxHeight: 'none',
    margin: '0',
    padding: '0',
    border: '0',
    background: 'transparent',
    overflow: 'hidden',
    pointerEvents: 'none',
    zIndex: '9999',
  });
  Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' });
  layer.appendChild(canvas);
  document.body.appendChild(layer);
  if (typeof layer.showPopover === 'function') {
    layer.popover = 'manual';
    try {
      layer.showPopover();
    } catch {
      // Stays a plain fixed layer.
    }
  }
  const remove = () => layer.remove();
  const low = lowEndDevice();
  const dpr = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return remove();
  ctx.scale(dpr, dpr);

  const pieces: Piece[] = [];
  const shapes: Piece['shape'][] = ['rect', 'rect', 'circle', 'ribbon'];
  for (const o of origins) {
    const spread = o.spread ?? 55;
    const count = Math.round((o.count ?? 70) * (low ? 0.45 : 1));
    for (let i = 0; i < count; i++) {
      const a = ((o.angle + (Math.random() - 0.5) * spread) * Math.PI) / 180;
      const speed = 9 + Math.random() * 9;
      pieces.push({
        x: o.x,
        y: o.y,
        vx: Math.cos(a) * speed,
        vy: -Math.sin(a) * speed,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)]!,
        shape: shapes[Math.floor(Math.random() * shapes.length)]!,
        spin: (Math.random() - 0.5) * 0.4,
        rotation: Math.random() * Math.PI,
        flutter: Math.random() * Math.PI * 2,
        life: 1,
      });
    }
  }

  const start = performance.now();
  let prev = start;
  const frame = (now: number) => {
    const t = now - start;
    // Physics in 60 fps steps, so a phone drawing at 30 fps isn't in slow motion.
    const steps = Math.min(3, Math.max(1, Math.round((now - prev) / 16.7)));
    prev = now;
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of pieces) {
      for (let s = 0; s < steps; s++) {
        p.vx *= DRAG;
        p.vy = p.vy * DRAG + GRAVITY;
        p.flutter += 0.12;
        p.x += p.vx + Math.sin(p.flutter) * 0.6;
        p.y += p.vy;
        p.rotation += p.spin;
        if (t > MAX_MS - 600) p.life = Math.max(0, p.life - 0.03);
      }
      if (p.y > h + 20 || p.life <= 0) continue;
      alive++;
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      // Paper turning in the air: the piece gets thinner and wider.
      ctx.scale(1, Math.cos(p.flutter));
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'ribbon') {
        ctx.fillRect(-p.size, -p.size / 6, p.size * 2, p.size / 3);
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3);
      }
      ctx.restore();
    }
    if (alive > 0 && t < MAX_MS) requestAnimationFrame(frame);
    else remove();
  };
  requestAnimationFrame(frame);
}

/** A short buzz on phones that support it; silently nothing elsewhere. */
export function buzz(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Some browsers throw before the first user gesture.
  }
}
