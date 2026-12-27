import { type Draw, P, upper, fit, text, centreIn } from '../poster-paint';
import type { PosterSize } from '../poster-design';
import { alpha, burstPath, glow, stripes } from '../poster-shapes';
import { blockHeight } from '../poster-text';

/**
 * Where the parts go: the burst with the big text, then the details and the shop's name. Wide
 * puts the text beside the burst; the others put it under.
 */
function layout({ width: W, height: H }: PosterSize) {
  if (W > H) {
    const x = 1150;
    return {
      band: 105,
      burst: { x: 460, y: 535, r: 325 },
      details: { x, width: 700, from: 280, to: 680, lines: 4, max: 66 },
      footer: { x, y: H - 130, width: 700 },
    };
  }
  const tall = H > W;
  const burst = tall ? { x: W / 2, y: 650, r: 420 } : { x: W / 2, y: 525, r: 320 };
  return {
    band: tall ? P + 70 : 110,
    burst,
    details: {
      x: W / 2,
      width: W - 2 * P,
      from: burst.y + burst.r + 20,
      to: H - (tall ? 125 : 105),
      lines: 2,
      max: tall ? 54 : 44,
    },
    footer: { x: W / 2, y: H - (tall ? 70 : 60), width: W - 2 * P },
  };
}

export const flash: Draw = (ctx, d, t, fam, size) => {
  const { width: W, height: H } = size;
  const at = layout(size);
  ctx.fillStyle = '#0e0e14';
  ctx.fillRect(0, 0, W, H);
  glow(ctx, W * 0.82, H * 0.12, 720, t.a, 0.6);
  glow(ctx, W * 0.1, H * 0.92, 600, t.a, 0.35);
  stripes(ctx, [0, 0, W, H], 'rgba(255,255,255,0.035)', 26, 64);

  const { x: cx, y: cy, r } = at.burst;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.06);
  burstPath(ctx, 0, 0, r, r * (5 / 6), 28);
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
    ctx.translate(W / 2, at.band);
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

  const big = fit(ctx, d.big, fam, {
    maxWidth: r * 1.38,
    maxLines: 3,
    max: Math.round(r * 0.476),
    min: Math.min(64, Math.round(r * 0.152)),
    weight: 900,
  });
  text(ctx, big, cx, cy - blockHeight(big, 1) / 2, fam, {
    color: '#ffffff',
    weight: 900,
    align: 'center',
    lineHeight: 1,
    shadow: { color: alpha(t.b, 0.8), blur: 24, y: 6 },
  });

  const { details, footer } = at;
  const det = fit(ctx, d.details, fam, {
    maxWidth: details.width,
    maxLines: details.lines,
    max: details.max,
    min: 30,
    weight: 500,
  });
  text(ctx, det, details.x, centreIn(details.from, details.to, blockHeight(det, 1.25)), fam, {
    color: '#ffffff',
    weight: 500,
    align: 'center',
    lineHeight: 1.25,
  });

  const foot = fit(ctx, d.footer, fam, {
    maxWidth: footer.width,
    maxLines: 1,
    max: 42,
    min: 26,
    weight: 700,
  });
  text(ctx, foot, footer.x, footer.y - (foot.size * 1.2) / 2, fam, {
    color: t.accent,
    weight: 700,
    align: 'center',
    lineHeight: 1.2,
  });
};
