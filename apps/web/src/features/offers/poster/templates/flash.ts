import { type Draw, W, H, P, upper, fit, text, centreIn } from '../poster-paint';
import { alpha, burstPath, glow, stripes } from '../poster-shapes';
import { blockHeight } from '../poster-text';

export const flash: Draw = (ctx, d, t, fam) => {
  ctx.fillStyle = '#0e0e14';
  ctx.fillRect(0, 0, W, H);
  glow(ctx, W * 0.82, H * 0.12, 720, t.a, 0.6);
  glow(ctx, W * 0.1, H * 0.92, 600, t.a, 0.35);
  stripes(ctx, [0, 0, W, H], 'rgba(255,255,255,0.035)', 26, 64);

  const cy = 650;
  ctx.save();
  ctx.translate(W / 2, cy);
  ctx.rotate(0.06);
  burstPath(ctx, 0, 0, 420, 350, 28);
  ctx.fillStyle = t.a;
  ctx.shadowColor = alpha(t.a, 0.7);
  ctx.shadowBlur = 60;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 6;
  ctx.strokeStyle = t.accent;
  ctx.stroke();
  ctx.restore();

  const top = fit(
    ctx,
    upper(d.top),
    fam,
    { maxWidth: W - 2 * P, maxLines: 1, max: 62, min: 34, weight: 900 },
    6,
  );
  if (top.lines.length) {
    ctx.save();
    ctx.translate(W / 2, P + 70);
    ctx.rotate(-0.07);
    ctx.fillStyle = t.accent;
    ctx.fillRect(-W, -62, 2 * W, 124);
    text(ctx, top, 3, -(top.size * 1.1) / 2, fam, {
      color: '#111111',
      weight: 900,
      align: 'center',
      lineHeight: 1.1,
      spacing: 6,
    });
    ctx.restore();
  }

  const big = fit(ctx, d.big, fam, { maxWidth: 580, maxLines: 3, max: 200, min: 64, weight: 900 });
  text(ctx, big, W / 2, cy - blockHeight(big, 1) / 2, fam, {
    color: '#ffffff',
    weight: 900,
    align: 'center',
    lineHeight: 1,
    shadow: { color: alpha(t.b, 0.8), blur: 24, y: 6 },
  });

  const det = fit(ctx, d.details, fam, {
    maxWidth: W - 2 * P,
    maxLines: 2,
    max: 54,
    min: 30,
    weight: 500,
  });
  text(ctx, det, W / 2, centreIn(cy + 440, 1225, blockHeight(det, 1.25)), fam, {
    color: '#ffffff',
    weight: 500,
    align: 'center',
    lineHeight: 1.25,
  });

  const foot = fit(ctx, d.footer, fam, {
    maxWidth: W - 2 * P,
    maxLines: 1,
    max: 42,
    min: 26,
    weight: 700,
  });
  text(ctx, foot, W / 2, H - 70 - (foot.size * 1.2) / 2, fam, {
    color: t.accent,
    weight: 700,
    align: 'center',
    lineHeight: 1.2,
  });
};
