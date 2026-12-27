import { cn } from '@adsapp/ui';

/**
 * The AdsApp mascot, from the brand guidelines (same file as the user app). Never recolour,
 * stretch or mirror it, show it once per layout, and keep it off App Pink. Set the height; the
 * width follows. Loaded lazily: the "not found" screens are part of every page, and the browser
 * would otherwise fetch the picture for all of them.
 */
export function Mascot({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small ready-made WebP from our own site
    <img
      src="/mascot/full.webp"
      alt=""
      width={384}
      height={640}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn('w-auto select-none', className)}
    />
  );
}
