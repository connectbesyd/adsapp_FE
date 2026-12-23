'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Put this on a page's own scroll box (the videos feed) so the bottom bar follows its scrolling too. */
export const BOTTOM_BAR_SCROLL_ATTR = 'data-bottom-bar-scroll';

/** Above this the page counts as "at the top": the bar shows. */
const TOP_ZONE = 64;
/** The strip every page keeps free for the bar at its end (app-shell.tsx, 5rem). */
const END_ZONE = 80;
/** Scroll down this far before the bar hides, so small jitters don't flicker it. */
const HIDE_STEP = 8;
/** Even a tiny scroll up brings it back. */
const SHOW_STEP = 2;

/**
 * True while the phone's bottom bar is out of the way (23 Dec 2026): it slides off while
 * scrolling down and comes back on the smallest scroll up, at the top, and at the end of a page (where
 * its strip would be empty). Marks <html data-bottom-bar="hidden">, so things that sit on the bar
 * (.follows-bottom-bar and [data-action-bar], globals.css) move with it.
 */
export function useBottomBarHidden(): boolean {
  const [hidden, setHidden] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    let source: Element | null = null;
    const pos = () => Math.max(0, source ? source.scrollTop : window.scrollY);
    /** Where the scrolling last turned round: the lowest point while hidden, the highest while shown. */
    let turn = pos();
    let away = false;
    let frame = 0;
    const read = () => {
      frame = 0;
      const y = pos();
      const page = document.documentElement;
      // Only the window: a video fills its box to the last one.
      const atEnd = !source && y + window.innerHeight >= page.scrollHeight - END_ZONE;
      if (y <= TOP_ZONE || atEnd) {
        away = false;
        turn = y;
      } else if (away) {
        turn = Math.max(turn, y);
        if (turn - y >= SHOW_STEP) away = false;
      } else {
        // In the videos box, a small swipe up snaps back down to the same video; that must not
        // hide the bar again, so the turning point is the video being left, not the scroll position.
        const h = source?.clientHeight;
        turn = Math.min(turn, h ? Math.ceil(y / h - 0.02) * h : y);
        if (y - turn > HIDE_STEP) {
          away = true;
          turn = y;
        }
      }
      setHidden(away);
    };
    const onScroll = (e: Event) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el && !el.hasAttribute(BOTTOM_BAR_SCROLL_ATTR)) return; // carousels, drawers, lists
      if (el !== source) {
        source = el;
        turn = pos();
      }
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    // Capture, because scroll events from inside a box don't bubble up to the document.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    if (!hidden) return;
    const root = document.documentElement;
    root.dataset.bottomBar = 'hidden';
    return () => {
      delete root.dataset.bottomBar;
    };
  }, [hidden]);

  return hidden;
}
