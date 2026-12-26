import { cn } from '@adsapp/ui';

/**
 * The AdsApp mascot, from the brand guidelines (pages 16 to 18). Fixed artwork: never recolour,
 * stretch or mirror it (that reverses the logo on the cap), show it once per layout, and keep it
 * off App Pink. It has no name yet: write "the AdsApp mascot".
 */
export const MASCOT_FULL = '/mascot/full.webp';
export const MASCOT_HEAD = '/mascot/head.webp';

/** Head to toe, for big moments and friendly empty screens. Set the height; the width follows. */
export function Mascot({ className, onLoad }: { className?: string; onLoad?: () => void }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small ready-made WebP from our own site
    <img
      src={MASCOT_FULL}
      alt=""
      width={384}
      height={640}
      decoding="async"
      draggable={false}
      onLoad={onLoad}
      className={cn('w-auto select-none', className)}
    />
  );
}

/** Head crop in a white circle, for speech bubbles and small spaces. */
export function MascotHead({ className }: { className?: string }) {
  return (
    <span className={cn('block shrink-0 overflow-hidden rounded-full bg-white', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small ready-made WebP from our own site */}
      <img
        src={MASCOT_HEAD}
        alt=""
        width={216}
        height={216}
        decoding="async"
        draggable={false}
        className="size-full select-none"
      />
    </span>
  );
}
