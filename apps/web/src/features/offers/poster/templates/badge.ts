import { type Draw, W, H, P, upper, fit, text, centreIn } from '../poster-paint';
import { alpha, circle, fillLinear, ring, stripes } from '../poster-shapes';
import { blockHeight } from '../poster-text';

export const badge: Draw = (ctx, d, t, fam) => {
  const split = Math.round(H * 0.62);
  fillLinear(ctx, [0, 0, W, split], t.a, t.b, [0, 0, W, split]);
  stripes(ctx, [0, 0, W, split], 'rgba(255,255,255,0.06)', 22, 64);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, split, W, H - split);
  ctx.fillStyle = t.b;
  ctx.fillRect(0, H - 120, W, 120);

  const top = fit(
    ctx,
    upper(d.top),
    fam,
    { maxWidth: W - 2 * P, maxLines: 2, max: 56, min: 30, weight: 800 },
    4,
  );
  text(ctx, top, W / 2 + 2, centreIn(P - 20, 300, blockHeight(top, 1.15)), fam, {
    color: '#ffffff',
    weight: 800,
    align: 'center',
    lineHeight: 1.15,
    spacing: 4,
  });

  const cx = W / 2;
  const cy = 600;
  const r = 280;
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

  const det = fit(ctx, d.details, fam, {
    maxWidth: W - 2 * P,
    maxLines: 3,
    max: 58,
    min: 32,
    weight: 600,
  });
  text(ctx, det, W / 2, centreIn(cy + r + 30, H - 150, blockHeight(det, 1.25)), fam, {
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
