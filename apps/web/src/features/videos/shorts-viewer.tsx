'use client';

import { type VideoCard } from '@adsapp/shared';
import { Spinner } from '@adsapp/ui';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Slide } from './shorts-slide';

const neverChanges = () => () => {};

/** Autoplay only when it's welcome: not with Data Saver on, not with reduced motion. */
function autoplayAllowed(): boolean {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    ?.saveData;
  return !saveData && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * YouTube Shorts-style viewer (U-24): one video per screen, swipe (or
 * arrow keys) to the next; the one on screen plays by itself, muted, on a
 * loop. Adsapp never hosts video: only the video on screen loads the
 * privacy-enhanced youtube-nocookie player; the rest are thumbnails.
 */
export function ShortsViewer({
  items,
  origin,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onReport,
  phoneTop,
}: {
  items: VideoCard[];
  origin: { lat: number; lng: number } | null;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onReport: (v: VideoCard) => void;
  /** Controls laid over the top of the video on phones (sort, post, back). */
  phoneTop?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  // False while the page is drawn on the server and first matched in the browser, then the real answer.
  const auto = useSyncExternalStore(neverChanges, autoplayAllowed, () => false);

  // The slide that is mostly on screen is the active one.
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { root, threshold: 0.6 },
    );
    root.querySelectorAll('[data-index]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items.length]);

  // Fetch the next page a few videos before the end.
  useEffect(() => {
    if (hasMore && !loadingMore && active >= items.length - 3) onLoadMore?.();
  }, [active, items.length, hasMore, loadingMore, onLoadMore]);

  function go(step: 1 | -1) {
    const root = box.current;
    if (root) root.scrollBy({ top: step * root.clientHeight, behavior: 'smooth' });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'ArrowDown' || e.key === 'j') go(1);
    else if (e.key === 'ArrowUp' || e.key === 'k') go(-1);
    else if (e.key === 'm') setMuted((m) => !m);
    else return;
    e.preventDefault();
  }

  return (
    <div className="fixed inset-0 z-20 bg-black md:relative md:inset-auto md:top-auto md:bottom-auto md:z-auto md:h-[calc(100dvh-290px)] md:min-h-[480px] md:bg-transparent">
      {phoneTop && (
        <div className="absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/60 to-transparent p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] md:hidden">
          {phoneTop}
        </div>
      )}
      <div
        ref={box}
        // The phone bottom bar slides away as this scrolls down (use-bottom-bar.ts). The box runs
        // behind the bar, so its height, and the snapping, never change.
        data-bottom-bar-scroll=""
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-label="Videos. Swipe or use the arrow keys for the next one; M turns sound on or off."
        className="size-full snap-y snap-mandatory [scrollbar-width:none] overflow-y-auto overscroll-contain focus:outline-none [&::-webkit-scrollbar]:hidden"
      >
        {items.map((v, i) => (
          <Slide
            key={v.id}
            index={i}
            video={v}
            origin={origin}
            active={i === active}
            near={Math.abs(i - active) <= 1}
            auto={auto}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onReport={() => onReport(v)}
          />
        ))}
        {loadingMore && (
          <div className="md:text-muted flex h-24 snap-start items-center justify-center text-white">
            <Spinner />
          </div>
        )}
      </div>
      {items.length > 1 && (
        <div className="absolute top-1/2 right-4 hidden -translate-y-1/2 flex-col gap-3 md:flex">
          <NavArrow label="Previous video" disabled={active === 0} onClick={() => go(-1)}>
            <ChevronUp className="size-6" />
          </NavArrow>
          <NavArrow label="Next video" disabled={active >= items.length - 1} onClick={() => go(1)}>
            <ChevronDown className="size-6" />
          </NavArrow>
        </div>
      )}
    </div>
  );
}

function NavArrow({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="bg-surface text-ink shadow-pop hover:bg-subtle flex size-12 items-center justify-center rounded-full disabled:opacity-40"
    >
      {children}
    </button>
  );
}
