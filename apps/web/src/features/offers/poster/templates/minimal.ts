import { type Draw, upper, fit, text, centreIn, flanked, fitStack } from '../poster-paint';
import { alpha, mix } from '../poster-shapes';

export const minimal: Draw = (ctx, d, t, fam, { width: W, height: H }) => {
  ctx.fillStyle = mix(t.a, '#ffffff', 0.93);
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = t.a;
  ctx.lineWidth = 8;
  ctx.strokeRect(44, 44, W - 88, H - 88);
  ctx.strokeStyle = alpha(t.a, 0.45);
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 66, W - 132, H - 132);

  const inner = W - 2 * 150;
  // Top and bottom lines sit closer to the edge on a Wide poster, to leave room for the text.
  const edge = H < 1000 ? 160 : 210;
  flanked(
    ctx,
    fit(
      ctx,
      upper(d.top),
      fam,
      { maxWidth: inner - 260, maxLines: 1, max: 36, min: 24, weight: 600 },
      10,
    ),
    W / 2,
    edge,
    fam,
    t.a,
    600,
    10,
  );

  const zone: [number, number] = [edge + 90, H - edge - 60];
  const { big, det, gap, height } = fitStack(
    ctx,
    fam,
    {
      text: d.big,
      o: { maxWidth: inner, maxLines: 3, max: 220, min: 80, weight: 800 },
      lineHeight: 1.02,
    },
    {
      text: d.details,
      o: { maxWidth: inner, maxLines: 3, max: 56, min: 32, weight: 500 },
      lineHeight: 1.3,
    },
    110,
    zone[1] - zone[0],
  );
  let y = centreIn(zone[0], zone[1], height);
  y = text(ctx, big, W / 2, y, fam, { color: t.b, weight: 800, align: 'center', lineHeight: 1.02 });
  if (det.lines.length) {
    ctx.save();
    ctx.translate(W / 2, y + gap / 2);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = t.a;
    ctx.fillRect(-10, -10, 20, 20);
    ctx.restore();
  }
  text(ctx, det, W / 2, y + gap, fam, {
    color: '#2e2b27',
    weight: 500,
    align: 'center',
    lineHeight: 1.3,
  });

  flanked(
    ctx,
    fit(ctx, d.footer, fam, { maxWidth: inner - 260, maxLines: 1, max: 42, min: 26, weight: 700 }),
    W / 2,
    H - edge + 10,
    fam,
    t.b,
    700,
    0,
  );
};
