'use client';

import { cn } from '@adsapp/ui';
import { QRCodeSVG } from 'qrcode.react';
import { forwardRef, useId } from 'react';

/**
 * The brand palette (16 Dec 2026): Midnight Navy squares on Pale Periwinkle, a Royal Blue frame.
 * Literal colours, not CSS tokens: the downloaded PNG is drawn from the SVG alone, and the stamp
 * stays the same in dark mode so phones always read dark squares on a light panel.
 */
const STAMP = { paper: '#ffffff', panel: '#e0e7fd', ink: '#101322', frame: '#3862fd' } as const;

/**
 * A QR code drawn as a postage stamp (16 Dec 2026): a white stamp with a
 * perforated edge, a pale periwinkle panel and navy squares. Navy on periwinkle
 * is about 15:1, well past what scanners need, and the panel gives the code
 * its quiet zone. One SVG, so `downloadPng` saves exactly what is shown.
 */
export const StampQr = forwardRef<SVGSVGElement, { value: string; label: string; size?: number; className?: string }>(function StampQr(
  { value, label, size = 260, className },
  ref,
) {
  const mask = `stamp-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  // Perforations: half-circle bites centred on each edge, one at every corner.
  const r = size * 0.026;
  const holes = Math.round(size / (r * 2.7));
  const step = size / holes;
  const centres = Array.from({ length: holes + 1 }, (_, i) => i * step);
  const panel = r * 2.4;
  const qr = size - panel * 2 - size * 0.1;
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      role="img"
      aria-label={label}
      className={cn('max-w-full drop-shadow-[0_6px_14px_rgb(16_19_34/0.18)]', className)}
    >
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width={size} height={size}>
          <rect width={size} height={size} fill="white" />
          {centres.flatMap((c) => [
            <circle key={`t${c}`} cx={c} cy={0} r={r} fill="black" />,
            <circle key={`b${c}`} cx={c} cy={size} r={r} fill="black" />,
            <circle key={`l${c}`} cx={0} cy={c} r={r} fill="black" />,
            <circle key={`r${c}`} cx={size} cy={c} r={r} fill="black" />,
          ])}
        </mask>
      </defs>
      <rect width={size} height={size} fill={STAMP.paper} mask={`url(#${mask})`} />
      <rect x={panel} y={panel} width={size - panel * 2} height={size - panel * 2} fill={STAMP.panel} stroke={STAMP.frame} strokeWidth={size * 0.008} />
      <QRCodeSVG
        value={value}
        x={(size - qr) / 2}
        y={(size - qr) / 2}
        size={qr}
        level="M"
        marginSize={0}
        bgColor={STAMP.panel}
        fgColor={STAMP.ink}
        aria-hidden
      />
    </svg>
  );
});

/** Save a stamp as a PNG (4× its size, for printing at the counter); the bites stay see-through. */
export async function downloadPng(svg: SVGSVGElement, fileName: string, scale = 4): Promise<void> {
  const size = svg.viewBox.baseVal.width;
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size * scale;
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = fileName;
    a.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}
