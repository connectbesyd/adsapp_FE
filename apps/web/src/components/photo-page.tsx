'use client';

import { cn } from '@adsapp/ui';
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';
import { BackButton } from '@/components/back-button';

/** Pinned under whatever is on top: nothing on phones, the app's top bar from `sm`, the header from `md`. */
const PINNED =
  'follows-top-bar sticky top-0 transition-[top] duration-200 ease-out motion-reduce:transition-none sm:top-[var(--mobile-bar,calc(4rem+env(safe-area-inset-top)))] md:top-24';

/**
 * `covered`: the white part has slid all the way up to the bar with Back and Share. `named`: the
 * page's heading is out of sight too, so the bar shows the name; a heading on the photo goes with
 * the photo, one in the white part a little later (never twice on the screen).
 */
function useSlide(bar: RefObject<HTMLElement | null>, sheet: RefObject<HTMLElement | null>) {
  const [covered, setCovered] = useState(false);
  const [named, setNamed] = useState(false);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      if (!bar.current || !sheet.current) return;
      const edge = bar.current.getBoundingClientRect().bottom + 2;
      const over = sheet.current.getBoundingClientRect().top <= edge;
      const heading = sheet.current.querySelector('h1');
      setCovered(over);
      setNamed(over && (!heading || heading.getBoundingClientRect().bottom <= edge));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [bar, sheet]);
  return { covered, named };
}

/**
 * A page with a photo across the top (owner, 30 Dec 2026): a doctor's or service's booking page
 * and an event. The photo stays put while the white part slides up over it; the round Back and
 * Share buttons on the photo end as a white bar with the page's name. Inside `photo`, mark what
 * drifts with `hero-photo` and text that fades with `hero-text` (globals.css).
 */
export function PhotoPage({
  label,
  title,
  fallback,
  actions,
  photo,
  photoClassName,
  photoHeight,
  footer,
  children,
}: {
  /** What the page is, for screen readers. */
  label: string;
  /** Shown in the bar once the page's own heading is out of sight. */
  title: string;
  /** Where Back goes when the page was opened from a link. */
  fallback: string;
  /** Buttons at the right of the bar; `round` is each one's look, on the photo or on the bar. */
  actions: (round: string) => ReactNode;
  photo: ReactNode;
  /** The photo's size and the colour behind it. */
  photoClassName?: string;
  /**
   * The photo's height on phones, as a CSS length: the page is then always long enough for the
   * white part to slide all the way up. null = nothing to scroll to: just the screen's height.
   */
  photoHeight: string | null;
  /** Under the page: the sticky action bar. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const { covered, named } = useSlide(barRef, sheetRef);
  return (
    <div
      style={photoHeight ? ({ '--photo-h': photoHeight } as CSSProperties) : undefined}
      className={cn(
        'flex flex-col max-sm:-mt-3 sm:gap-4',
        // The screen, and what the photo loses to the top bar on the way up.
        photoHeight
          ? 'max-sm:min-h-[calc(100dvh+var(--photo-h)-8.75rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))]'
          : 'max-sm:min-h-[calc(100dvh-4rem-env(safe-area-inset-bottom))]',
      )}
    >
      {/* `data-page-header`: on phones the photo takes the place of the app's top bar.
          overflow-clip, not hidden: hidden would stop the photo and the bar from sticking.
          keep-inset: the page is edge to edge itself; what is in it is not pulled out (globals.css). */}
      <section
        data-page-header=""
        aria-label={label}
        className="keep-inset bg-surface sm:rounded-card relative isolate max-sm:-mx-3 max-sm:flex max-sm:flex-1 max-sm:flex-col sm:overflow-clip"
      >
        {/* No height of its own, so the photo starts at the very top. */}
        <div className={cn(PINNED, 'z-20 h-0 shrink-0')}>
          <div
            ref={barRef}
            className={cn(
              'absolute inset-x-0 top-0 flex h-16 items-center gap-3 px-3 transition-[background-color,box-shadow] duration-200 max-sm:h-[calc(4rem+env(safe-area-inset-top))] max-sm:pt-[env(safe-area-inset-top)]',
              // Between the buttons the photo can still be swiped and tapped.
              covered
                ? 'bg-surface shadow-[0_6px_12px_-10px_rgb(0_0_0/0.35)]'
                : 'pointer-events-none *:pointer-events-auto',
            )}
          >
            <BackButton
              overlay
              fallback={fallback}
              label="Back"
              className={cn(covered && 'bg-canvas')}
            />
            {/* A copy of the page's own heading, for the eye only. */}
            <p
              aria-hidden
              className={cn(
                'text-ink min-w-0 flex-1 truncate text-center font-bold transition-opacity duration-200',
                !named && 'pointer-events-none! opacity-0',
              )}
            >
              {title}
            </p>
            {actions(
              cn('backdrop-blur-sm', covered ? 'bg-canvas' : 'bg-surface/85 hover:bg-surface'),
            )}
          </div>
        </div>
        {/* PINNED last: it wins over a `relative` in the photo's own classes. */}
        <div className={cn('w-full shrink-0 overflow-hidden', photoClassName, PINNED)}>{photo}</div>
        <div
          ref={sheetRef}
          className={cn(
            'bg-surface relative z-10 -mt-5 flex flex-col gap-6 px-4 pt-5 pb-5 transition-[border-radius] duration-200 max-sm:flex-1 sm:px-5',
            covered ? 'rounded-t-none' : 'rounded-t-[20px]',
          )}
        >
          {children}
        </div>
      </section>
      {footer}
    </div>
  );
}
