import { cn } from '@adsapp/ui';

/** The round button behind the menu icon: the same in the top bar and in the drawer, at the same spot. */
export const MENU_BUTTON =
  'flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas text-ink';

const EASE = 'duration-300 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none';

/**
 * Three lines that fold into a left arrow (18 Dec 2026): the outer lines
 * shorten and swing onto the middle one's end to make the arrow head, while
 * the whole icon turns half a circle, so the head ends up on the left.
 */
export function MenuIcon({ arrow = false, className }: { arrow?: boolean; className?: string }) {
  const bar = cn(
    'absolute inset-x-0.5 h-0.5 origin-right rounded-full bg-current transition-transform',
    EASE,
  );
  return (
    <span
      aria-hidden
      className={cn(
        'relative block size-5 transition-transform',
        EASE,
        arrow && 'rotate-180',
        className,
      )}
    >
      <span className={cn(bar, 'top-1', arrow && 'translate-y-[5px] scale-x-[0.6] rotate-45')} />
      <span className={cn(bar, 'top-[9px]')} />
      <span
        className={cn(bar, 'top-[14px]', arrow && '-translate-y-[5px] scale-x-[0.6] -rotate-45')}
      />
    </span>
  );
}
