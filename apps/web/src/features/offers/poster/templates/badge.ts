import { type Draw, P, upper, fit, text, centreIn } from '../poster-paint';
import type { PosterSize } from '../poster-design';
import { alpha, circle, fillLinear, ring, stripes } from '../poster-shapes';
import { blockHeight } from '../poster-text';

/**
 * Where the parts go: a coloured panel with the round badge, the details on white. Wide puts
 * them side by side; the others one above the other.
 */
function layout({ width: W, height: H }: PosterSize) {
  if (W > H) {
    const half = W / 2;
    return {
      panel: [0, 0, half, H] as Rect,
      top: [40, 190],
      badge: { x: half / 2, y: 475, r: 265 },
      details: { x: half + half / 2, width: half - 2 * 70, from: 60, to: H - 180, lines: 5 },
    };
  }
  const badge = H > W ? { x: W / 2, y: 600, r: 280 } : { x: W / 2, y: 445, r: 235 };
  return {
    panel: [0, 0, W, Math.round(H * 0.62)] as Rect,
    top: H > W ? [P - 20, 300] : [40, 190],
    badge,
    details: { x: W / 2, width: W - 2 * P, from: badge.y + badge.r + 30, to: H - 150, lines: 3 },
  };
}
type Rect = [number, number, number, number];

export const badge: Draw = (ctx, d, t, fam, size) => {
  const { width: W, height: H } = size;
  const at = layout(size);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  fillLinear(ctx, at.panel, t.a, t.b, at.panel);
  stripes(ctx, at.panel, 'rgba(255,255,255,0.06)', 22, 64);
  ctx.fillStyle = t.b;
  ctx.fillRect(0, H - 120, W, 120);

  const top = fit(
    ctx,
    upper(d.top),
    fam,
    { maxWidth: at.panel[2] - 2 * P, maxLines: 2, max: 56, min: 30, weight: 800 },
    4,
  );
  text(ctx, top, at.badge.x + 2, centreIn(at.top[0]!, at.top[1]!, blockHeight(top, 1.15)), fam, {
    color: '#ffffff',
    weight: 800,
    align: 'center',
    lineHeight: 1.15,
    spacing: 4,
  });

  const { x: cx, y: cy, r } = at.badge;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  circle(ctx, cx, cy, r, t.accent);
  ctx.restore();
  ctx.save();
  ctx.setLineDash([18, 14]);
  ring(ctx, cx, cy, r - 26, 5, alpha(t.b, 0.45));
  ctx.restore();
  const big = fit(ctx, d.big, fam, {
    maxWidth: 2 * (r - 92),
    maxLines: 3,
    max: 190,
    min: 56,
    weight: 900,
  });
  text(ctx, big, cx, cy - blockHeight(big, 1) / 2, fam, {
    color: t.b,
    weight: 900,
    align: 'center',
    lineHeight: 1,
  });

  const { details } = at;
  const det = fit(ctx, d.details, fam, {
    maxWidth: details.width,
    maxLines: details.lines,
    max: 58,
    min: 32,
    weight: 600,
  });
  text(ctx, det, details.x, centreIn(details.from, details.to, blockHeight(det, 1.25)), fam, {
    color: '#1d1d22',
    weight: 600,
    align: 'center',
    lineHeight: 1.25,
  });

  const foot = fit(ctx, d.footer, fam, {
    maxWidth: W - 2 * P,
    maxLines: 1,
    max: 44,
    min: 26,
    weight: 700,
  });
  text(ctx, foot, W / 2, H - 60 - (foot.size * 1.2) / 2, fam, {
    color: '#ffffff',
    weight: 700,
    align: 'center',
    lineHeight: 1.2,
  });
};
