'use client';

import { imageSrcSet, type Media } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { ChevronLeft, ChevronRight, Heart, TicketPercent } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';

/**
 * Offer photos in 4:5 frames, swiped sideways (arrows on laptops).
 *
 * - `carousel` (the offer page): one full-width photo at a time, with dots.
 * - `tiles` (feed cards): on phones one poster fills most of the row with a
 *   peek of the next (a single poster is full width, up to 400 px); from
 *   `sm` every poster is the same size, two side by side (UX P1-2).
 *
 * With `onDoubleTap` a double tap likes the post and shows a heart; a single
 * tap then waits a moment before `onTap` (e.g. open the offer).
 */
export function PhotoFrame({
  photos,
  alt,
  className,
  onTap,
  onDoubleTap,
  layout = 'carousel',
  priority = false,
}: {
  photos: Media[];
  alt: string;
  className?: string;
  onTap?: () => void;
  onDoubleTap?: () => void;
  layout?: 'carousel' | 'tiles';
  /** Load the first photo eagerly at high priority (the page's largest paint). */
  priority?: boolean;
}) {
  const tiles = layout === 'tiles';
  /** Tiles show two at a time, so the last "page" starts at the second-last photo. */
  const lastIndex = Math.max(0, photos.length - (tiles ? 2 : 1));
  const [index, setIndex] = useState(0);
  const [burst, setBurst] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (tapTimer.current) clearTimeout(tapTimer.current);
  }, []);

  function tap() {
    if (!onDoubleTap) return onTap?.();
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      setBurst((b) => b + 1);
      onDoubleTap();
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      onTap?.();
    }, 280);
  }

  /** Width of one step: a whole frame, or one tile plus the gap. */
  function step(el: HTMLDivElement) {
    const first = el.firstElementChild as HTMLElement | null;
    return tiles && first ? first.offsetWidth + TILE_GAP_PX : el.clientWidth;
  }

  function go(to: number) {
    const el = strip.current;
    if (el) el.scrollTo({ left: to * step(el), behavior: 'smooth' });
  }

  const clickable = (onTap || onDoubleTap) && 'cursor-pointer';
  const tileWidth = photos.length <= 1 ? SINGLE_TILE_WIDTH : TILE_WIDTH;
  /** Keyboard users open the post with Enter, as a tap would (UX P1-2). */
  const keyboard = onTap
    ? {
        role: 'link' as const,
        tabIndex: 0,
        onKeyDown: (e: KeyboardEvent) => {
          if (e.key === 'Enter') onTap();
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
          'rounded-card bg-canvas text-muted flex aspect-[4/5] items-center justify-center',
          tiles ? tileWidth : 'w-full',
          clickable,
          className,
        )}
      >
        <TicketPercent className="size-10" aria-hidden />
      </div>
    );
  }
  return (
    <div className={cn('group relative', !tiles && 'rounded-card bg-canvas overflow-hidden', className)}>
      <div
        ref={strip}
        onClick={tap}
        {...keyboard}
        className={cn(
          'flex w-full snap-x snap-mandatory scrollbar-none overflow-x-auto select-none',
          tiles ? 'gap-3' : 'aspect-[4/5]',
          clickable,
        )}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.min(lastIndex, Math.round(el.scrollLeft / step(el))));
        }}
      >
        {photos.map((p, i) => {
          const img = (
            <img
              key={p.key}
              src={p.url}
              srcSet={imageSrcSet(p)}
              sizes={tiles ? `(min-width: 640px) 340px, ${photos.length <= 1 ? '100vw' : '80vw'}` : '(min-width: 640px) 600px, 100vw'}
              alt={photos.length > 1 ? `${alt} (${i + 1} of ${photos.length})` : alt}
              className={cn('h-full w-full object-cover', !tiles && 'shrink-0 snap-center')}
              loading={i === 0 ? undefined : 'lazy'}
              fetchPriority={priority && i === 0 ? 'high' : undefined}
              decoding="async"
              draggable={false}
            />
          );
          return tiles ? (
            <div key={p.key} className={cn('rounded-card bg-canvas aspect-[4/5] shrink-0 snap-start overflow-hidden', tileWidth)}>
              {img}
            </div>
          ) : (
            img
          );
        })}
      </div>
      {burst > 0 && (
        <Heart
          key={burst}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 size-24 -translate-x-1/2 -translate-y-1/2 animate-like-burst fill-white text-white drop-shadow-lg"
        />
      )}
      {lastIndex > 0 && (
        <>
          {index > 0 && (
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(index - 1)}
              className="absolute top-1/2 left-2 hidden size-9 pointer-coarse:size-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/85 text-ink shadow group-hover:flex focus-visible:flex"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
          )}
          {index < lastIndex && (
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(index + 1)}
              className="absolute top-1/2 right-2 hidden size-9 pointer-coarse:size-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/85 text-ink shadow group-hover:flex focus-visible:flex"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          )}
          {!tiles && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
              {photos.map((p, i) => (
                <span key={p.key} className={cn('size-1.5 rounded-full', i === index ? 'bg-white' : 'bg-white/50')} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** From `sm`, two tiles and one 12 px gap fill the row; on phones one wide tile shows with a peek of the next. */
const TILE_GAP_PX = 12;
const TILE_WIDTH = 'w-[78%] sm:w-[calc((100%-12px)/2)]';
const SINGLE_TILE_WIDTH = 'w-full max-w-[400px] sm:w-[calc((100%-12px)/2)]';

/** The offer's photos in order; older offers may only have the cover. */
export function offerPhotos(offer: { images: Media[]; poster: Media | null }): Media[] {
  return offer.images.length > 0 ? offer.images : offer.poster ? [offer.poster] : [];
}
