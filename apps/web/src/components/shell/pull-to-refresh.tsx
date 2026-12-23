'use client';

import { cn } from '@adsapp/ui';
import { type InfiniteData, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/** How far the circle must come down (px) for letting go to refresh, and the furthest it goes. */
const TRIGGER = 64;
const MAX = 96;
/** The circle moves less than the finger, so it feels like pulling against something. */
const DRAG = 0.5;
/** Finger travel before it is clear whether this is a pull or a sideways swipe. */
const SLOP = 8;
/** The spinner stays at least this long, so a quick answer still reads as a refresh. */
const MIN_SPIN_MS = 600;

/** Not a pull: the finger is on something above the page (a sheet, the videos), or in a scrolled box. */
function ownsTouch(target: EventTarget | null): boolean {
  for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
    if (el === document.body) return false;
    if (el.scrollTop > 0) return true;
    const style = getComputedStyle(el);
    if (style.position === 'fixed' || style.touchAction === 'none') return true;
  }
  return false;
}

/**
 * Drag down at the top of a page to get it fresh (23 Dec 2026). Our own, because the browser's is
 * off (`overscroll-behavior-y: none` in globals.css) and iPhones have none for installed apps. It
 * asks the server again for what is on screen instead of reloading the browser page, so nothing
 * flashes white and typed text stays.
 */
export function PullToRefresh() {
  const client = useQueryClient();
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    let start: { x: number; y: number } | null = null;
    let pulling = false;
    let distance = 0;
    let alive = true;

    const reset = () => {
      start = null;
      pulling = false;
      distance = 0;
      setPull(0);
    };
    const refresh = async () => {
      busy.current = true;
      setRefreshing(true);
      // A long list starts again from its first page, not with every page loaded so far.
      client.setQueriesData<InfiniteData<unknown>>(
        {
          type: 'active',
          predicate: (q) => {
            const data = q.state.data as Partial<InfiniteData<unknown>> | undefined;
            return Array.isArray(data?.pages) && Array.isArray(data.pageParams);
          },
        },
        (d) => d && { pages: d.pages.slice(0, 1), pageParams: d.pageParams.slice(0, 1) },
      );
      router.refresh(); // pages drawn on the server (a shop's page)
      await Promise.all([
        client.refetchQueries({ type: 'active' }),
        new Promise((done) => setTimeout(done, MIN_SPIN_MS)),
      ]);
      busy.current = false;
      if (alive) setRefreshing(false);
    };

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (start) return reset(); // a second finger: zooming
      if (!t || e.touches.length > 1 || busy.current || window.scrollY > 0) return;
      if (ownsTouch(e.target)) return;
      start = { x: t.clientX, y: t.clientY };
    };
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!start || !t) return;
      const dx = Math.abs(t.clientX - start.x);
      const dy = t.clientY - start.y;
      if (!pulling) {
        if (dx < SLOP && Math.abs(dy) < SLOP) return;
        if (dy <= dx) return reset(); // sideways, or up
        pulling = true;
      }
      if (window.scrollY > 0) return reset();
      distance = Math.min(MAX, Math.max(0, (dy - SLOP) * DRAG));
      setPull(distance);
    };
    const onEnd = () => {
      const go = pulling && distance >= TRIGGER;
      reset();
      if (go) void refresh();
    };

    document.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: true });
    document.addEventListener('touchend', onEnd);
    document.addEventListener('touchcancel', reset);
    return () => {
      alive = false;
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
      document.removeEventListener('touchcancel', reset);
    };
  }, [client, router]);

  const y = refreshing ? TRIGGER : pull;
  return (
    <>
      <p role="status" className="sr-only">
        {refreshing ? 'Refreshing' : ''}
      </p>
      <div
        aria-hidden
        className={cn(
          'bg-surface text-primary shadow-pop pointer-events-none fixed top-[calc(env(safe-area-inset-top)+0.75rem)] left-1/2 z-40 -ml-5 flex size-10 items-center justify-center rounded-full',
          // Follows the finger exactly; glides only once let go.
          pull === 0 && 'transition duration-200 ease-out motion-reduce:transition-none',
        )}
        style={{ transform: `translateY(${y}px)`, opacity: Math.min(1, y / 40) }}
      >
        <RefreshCw
          className={cn('size-5', refreshing && 'animate-spin')}
          style={refreshing ? undefined : { transform: `rotate(${pull * 4}deg)` }}
        />
      </div>
    </>
  );
}
