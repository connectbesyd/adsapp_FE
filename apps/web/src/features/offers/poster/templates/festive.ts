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
import { alpha, circle, glow, mix, seeded, sparkle } from '../poster-shapes';

export const festive: Draw = (ctx, d, t, fam) => {
  const g = ctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.42, 950);
  g.addColorStop(0, t.a);
  g.addColorStop(1, t.b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 120, 140, 420, t.accent, 0.28);
  glow(ctx, W - 100, H - 160, 380, t.accent, 0.18);

  // Confetti around the edges, away from the text.
  const rand = seeded(11);
  const colours = [t.accent, '#ffffff', mix(t.accent, t.a, 0.35)];
  for (let i = 0; i < 90; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = rand();
    if (x > P + 30 && x < W - P - 30 && y > 250 && y < H - 230) continue;
    if (Math.abs(x - W / 2) < 330 && y > H - P - 80) continue; // the bottom line
    if (i % 3 === 0) sparkle(ctx, x, y, 12 + r * 20, alpha(t.accent, 0.95));
    else if (i % 3 === 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r * Math.PI);
      ctx.fillStyle = colours[i % colours.length]!;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-7, -15, 14, 30);
      ctx.restore();
    } else circle(ctx, x, y, 4 + r * 6, 'rgba(255,255,255,0.55)');
  }

  let zoneTop = P + 60;
  const top = fit(
    ctx,
    upper(d.top),
    fam,
    { maxWidth: W - 2 * P - 220, maxLines: 1, max: 42, min: 26, weight: 800 },
    5,
  );
  if (top.lines.length) {
    const w = lineWidth(ctx, top, fam, 800, 5) + 120;
    const h = 96;
    const x = (W - w) / 2;
    const y = P + 20;
    ctx.fillStyle = mix(t.accent, t.b, 0.4);
    for (const side of [-1, 1]) {
      const ex = side < 0 ? x - 50 : x + w + 50;
      ctx.beginPath();
      ctx.moveTo(side < 0 ? x + 40 : x + w - 40, y + 22);
      ctx.lineTo(ex, y + 22);
      ctx.lineTo(ex + side * -26, y + 22 + h / 2);
      ctx.lineTo(ex, y + 22 + h);
      ctx.lineTo(side < 0 ? x + 40 : x + w - 40, y + 22 + h);
      ctx.fill();
    }
    ctx.fillStyle = t.accent;
    ctx.fillRect(x, y, w, h);
    text(ctx, top, W / 2, y + h / 2 - (top.size * 1.1) / 2, fam, {
      color: t.b,
      weight: 800,
      align: 'center',
      lineHeight: 1.1,
      spacing: 5,
    });
    zoneTop = y + h + 90;
  }

  const zone: [number, number] = [zoneTop, H - P - 130];
  const { big, det, gap, height } = fitStack(
    ctx,
    fam,
    {
      text: d.big,
      o: { maxWidth: W - 2 * P, maxLines: 3, max: 250, min: 90, weight: 900 },
      lineHeight: 1,
    },
    {
      text: d.details,
      o: { maxWidth: W - 2 * P - 40, maxLines: 3, max: 60, min: 34, weight: 500 },
      lineHeight: 1.25,
    },
    46,
    zone[1] - zone[0],
  );
  let y = centreIn(zone[0], zone[1], height);
  y = text(ctx, big, W / 2, y, fam, {
    color: t.accent,
    weight: 900,
    align: 'center',
    lineHeight: 1,
    shadow: { color: alpha(t.b, 0.55), blur: 18, y: 8 },
  });
  text(ctx, det, W / 2, y + gap, fam, {
    color: '#ffffff',
    weight: 500,
    align: 'center',
    lineHeight: 1.25,
  });

  const foot = fit(ctx, d.footer, fam, {
    maxWidth: W - 2 * P - 160,
    maxLines: 1,
    max: 46,
    min: 28,
    weight: 700,
  });
  if (foot.lines.length) {
    const cy = H - P - 30;
    const w = lineWidth(ctx, foot, fam, 700);
    sparkle(ctx, W / 2 - w / 2 - 44, cy, 20, t.accent);
    sparkle(ctx, W / 2 + w / 2 + 44, cy, 20, t.accent);
    text(ctx, foot, W / 2, cy - (foot.size * 1.2) / 2, fam, {
      color: '#ffffff',
      weight: 700,
      align: 'center',
      lineHeight: 1.2,
    });
  }
};
