'use client';

import { imageSrcSet, type Media } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { TicketPercent } from '@/components/solid-icons';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { FEED_PHOTO } from '@/lib/image-sizes';

/**
 * Offer and event photos in one fixed frame (16 Dec 2026, owner's call): every post is the same
 * size on a given device, whatever shape its photos are.
 *
 * - The frame is always 4:5 (the poster shape), across the card, but never taller than 520 px
 *   (416 px wide), centred: full width on phones, the same 416 × 520 on tablets and laptops.
 * - Photos always fill the frame, trimmed from the middle when their shape differs: never
 *   letterboxed, never shown over a blur. A tap shows the whole photo (PhotoViewer).
 * - Several photos show one at a time on every screen, swiped sideways, with dots, a "1/3"
 *   count and arrows on laptops.
 *
 * Photos fade in. Only a `priority` photo loads at once; the rest load lazily as they come near
 * the screen, each at the size the screen needs (`sizes`, lib/image-sizes.ts).
 *
 * With `onDoubleTap` a double tap likes the post and shows a heart; a single tap then waits a
 * moment before `onTap` (e.g. open the offer).
 */
export function PhotoFrame({
  photos,
  alt,
  className,
  onTap,
  onDoubleTap,
  priority = false,
  sizes = FEED_PHOTO,
}: {
  photos: Media[];
  alt: string;
  className?: string;
  /** A single tap, with the photo tapped (0 = the first). */
  onTap?: (index: number) => void;
  onDoubleTap?: () => void;
  /** Load the first photo at once at high priority (the page's largest paint). */
  priority?: boolean;
  /** How wide one photo is on screen (lib/image-sizes.ts); defaults to a feed card's frame. */
  sizes?: string;
}) {
  const single = photos.length <= 1;
  const [index, setIndex] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: true });
  const [burst, setBurst] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (tapTimer.current) clearTimeout(tapTimer.current);
    },
    [],
  );

  /** Width of one step: one frame. */
  function step(el: HTMLDivElement) {
    return el.clientWidth;
  }
  function measure() {
    const el = strip.current;
    if (!el) return;
    // A strip with no width yet (hidden, not laid out) is at its first photo.
    const width = step(el);
    setIndex(width > 0 ? Math.min(photos.length - 1, Math.round(el.scrollLeft / width)) : 0);
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measure reads the DOM only
  }, [photos.length]);

  function go(to: number) {
    const el = strip.current;
    if (el) el.scrollTo({ left: to * step(el), behavior: 'smooth' });
  }

  function tap(e: { target: EventTarget }) {
    const tapped = Number(
      (e.target as HTMLElement).closest<HTMLElement>('[data-photo]')?.dataset.photo ?? index,
    );
    if (!onDoubleTap) return onTap?.(tapped);
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      setBurst((b) => b + 1);
      onDoubleTap();
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      onTap?.(tapped);
    }, 280);
  }

  const clickable = (onTap || onDoubleTap) && 'cursor-pointer';
  /** Keyboard users open the post with Enter, as a tap would (UX P1-2). */
  const keyboard = onTap
    ? {
        role: 'link' as const,
        tabIndex: 0,
        onKeyDown: (e: KeyboardEvent) => {
          if (e.key === 'Enter') onTap(index);
        },
      }
    : {};

  if (photos.length === 0) {
    return (
      <div
        onClick={tap}
        {...keyboard}
        aria-label={onTap ? alt : undefined}
        className={cn(
          'rounded-card bg-canvas text-muted flex w-full items-center justify-center',
          FRAME,
          clickable,
          className,
        )}
      >
        <TicketPercent className="size-10" aria-hidden />
      </div>
    );
  }
  return (
    <div
      className={cn('group rounded-card bg-canvas relative overflow-hidden', FRAME, className)}
    >
      <div
        ref={strip}
        onClick={tap}
        {...keyboard}
        className={cn(
          'flex size-full snap-x snap-mandatory scrollbar-none overflow-x-auto overscroll-x-contain select-none',
          clickable,
        )}
        onScroll={measure}
      >
        {photos.map((p, i) => (
          <div
            key={p.key}
            data-photo={i}
            className="relative size-full shrink-0 snap-center overflow-hidden"
          >
            <Photo
              photo={p}
              alt={photos.length > 1 ? `${alt} (${i + 1} of ${photos.length})` : alt}
              sizes={sizes}
              eager={priority && i === 0}
            />
          </div>
        ))}
      </div>
      {burst > 0 && (
        <Heart
          key={burst}
          aria-hidden
          className="animate-like-burst pointer-events-none absolute top-1/2 left-1/2 size-24 -translate-x-1/2 -translate-y-1/2 fill-white text-white drop-shadow-lg"
        />
      )}
      {!single && (
        <>
          <span
            className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/55 px-2 py-0.5 text-xs font-semibold text-white tabular-nums"
            aria-hidden
          >
            {index + 1}/{photos.length}
          </span>
          <div
            className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5"
            aria-hidden
          >
            {photos.map((p, i) => (
              <span
                key={p.key}
                className={cn(
                  'size-1.5 rounded-full shadow-sm',
                  i === index ? 'bg-white' : 'bg-white/55',
                )}
              />
            ))}
          </div>
        </>
      )}
      {/* Arrows for mouse and keyboard (phones swipe): shown on hover or focus. `display:none` until
          hover would keep them out of the Tab order, so they stay in the layout, see-through. */}
      {!edges.start && (
        <button
          type="button"
          aria-label="Previous photo"
          onClick={() => go(index - 1)}
          className="bg-surface/85 text-ink absolute top-1/2 left-2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full opacity-0 shadow transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-fine:flex"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
      )}
      {!edges.end && (
        <button
          type="button"
          aria-label="Next photo"
          onClick={() => go(index + 1)}
          className="bg-surface/85 text-ink absolute top-1/2 right-2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full opacity-0 shadow transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-fine:flex"
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      )}
    </div>
  );
}

/** Fills its frame, fading in once loaded. */
function Photo({ photo, alt, sizes, eager }: { photo: Media; alt: string; sizes: string; eager: boolean }) {
  const [shown, setShown] = useState(eager);
  function loaded(img: HTMLImageElement) {
    if (!img.naturalWidth || !img.naturalHeight) return;
    setShown(true);
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- CDN images; sizes come from the worker
    <img
      // A photo that loaded before the page came alive fires no load event: check on mount too.
      ref={(img) => {
        if (img?.complete) loaded(img);
      }}
      onLoad={(e) => loaded(e.currentTarget)}
      onError={() => setShown(true)}
      src={photo.url}
      srcSet={imageSrcSet(photo)}
      sizes={sizes}
      alt={alt}
      className={cn(
        'size-full object-cover transition-opacity duration-300 motion-reduce:transition-none',
        !shown && 'opacity-0',
      )}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      draggable={false}
    />
  );
}

/** Every post's frame: 4:5 (width ÷ height). */
export const FRAME_RATIO = 4 / 5;
/** The tallest a frame gets (px); its width stops at 520 × 4/5 = 416 px. Keep FEED_PHOTO in step. */
export const FRAME_MAX_HEIGHT_PX = 520;
/** 4:5 across the card, no wider than 416 px (so no taller than 520 px), centred. */
const FRAME = 'mx-auto aspect-[4/5] w-full max-w-[416px]';

/** The offer's photos in order; older offers may only have the cover. */
export function offerPhotos(offer: { images: Media[]; poster: Media | null }): Media[] {
  return offer.images.length > 0 ? offer.images : offer.poster ? [offer.poster] : [];
}
