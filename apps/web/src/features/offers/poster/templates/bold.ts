import {
  type Draw,
  W,
  H,
  P,
  upper,
  fit,
  text,
  lineWidth,
  centreIn,
  fitStack,
} from '../poster-paint';
import { circle, fillLinear, ring, roundRectPath } from '../poster-shapes';

export const bold: Draw = (ctx, d, t, fam) => {
  fillLinear(ctx, [0, 0, W, H], t.a, t.b, [0, 0, W, H]);
  ring(ctx, W - 60, 170, 250, 70, 'rgba(255,255,255,0.10)');
  circle(ctx, 160, H - 140, 260, 'rgba(255,255,255,0.06)');
  circle(ctx, W - 150, H - 400, 70, 'rgba(255,255,255,0.08)');

  const top = fit(
    ctx,
    upper(d.top),
    fam,
    { maxWidth: W - 2 * P - 80, maxLines: 1, max: 40, min: 24, weight: 700 },
    4,
  );
  if (top.lines.length) {
    const w = lineWidth(ctx, top, fam, 700, 4) + 72;
    roundRectPath(ctx, P, P, w, 88, 44);
    ctx.fillStyle = t.accent;
    ctx.fill();
    text(ctx, top, P + w / 2 + 2, P + 44 - (top.size * 1.1) / 2, fam, {
      color: t.b,
      weight: 700,
      align: 'center',
      lineHeight: 1.1,
      spacing: 4,
    });
  }

  const zone: [number, number] = [P + 140, H - P - 140];
  const { big, det, gap, height } = fitStack(
    ctx,
    fam,
    {
      text: d.big,
      o: { maxWidth: W - 2 * P, maxLines: 3, max: 250, min: 90, weight: 900 },
      lineHeight: 0.98,
    },
    {
      text: d.details,
      o: { maxWidth: W - 2 * P, maxLines: 3, max: 62, min: 34, weight: 500 },
      lineHeight: 1.25,
    },
    44,
    zone[1] - zone[0],
  );
  let y = centreIn(zone[0], zone[1], height);
  y = text(ctx, big, P, y, fam, {
    color: '#ffffff',
    weight: 900,
    align: 'left',
    lineHeight: 0.98,
    shadow: { color: 'rgba(0,0,0,0.18)', blur: 24, y: 6 },
  });
  text(ctx, det, P, y + gap, fam, {
    color: 'rgba(255,255,255,0.92)',
    weight: 500,
    align: 'left',
    lineHeight: 1.25,
  });

  const foot = fit(ctx, d.footer, fam, {
    maxWidth: W - 2 * P,
    maxLines: 1,
    max: 46,
    min: 28,
    weight: 700,
  });
  if (foot.lines.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(P, H - P - 86, 120, 6);
    text(ctx, foot, P, H - P - 56, fam, {
      color: '#ffffff',
      weight: 700,
      align: 'left',
      lineHeight: 1.2,
    });
  }
};
