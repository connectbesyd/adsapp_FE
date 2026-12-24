'use client';

import { imageSrcSet, type Media } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** A history step waiting to be dropped after the viewer closed. */
let pendingBack: ReturnType<typeof setTimeout> | null = null;

/**
 * Full-screen photo viewer (14 Dec 2026): tapping a post's photo opens it here
 * instead of leaving the feed. Swipe (arrows and ←/→ on laptops) between
 * photos; ✕, Esc, a tap on the dark background or the phone's back button
 * closes it. `link` adds a button under the photo, e.g. "Order item" (22 Dec 2026): it takes
 * the viewer's history step for the new page, so back returns to where the photo was opened.
 */
export function PhotoViewer({
  photos,
  start,
  alt,
  link,
  onClose,
}: {
  photos: Media[];
  start: number;
  alt: string;
  link?: { href: string; label: string };
  onClose: () => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [index, setIndex] = useState(start);
  const closeFn = useRef(onClose);
  useEffect(() => {
    closeFn.current = onClose;
  }, [onClose]);

  // Opening adds a history step, so the phone's back button closes the viewer, not the page.
  const closedByBack = useRef(false);
  useEffect(() => {
    // Mounted again at once (React's dev double-mount): keep the step already added.
    if (pendingBack) {
      clearTimeout(pendingBack);
      pendingBack = null;
    } else {
      window.history.pushState({ ...(window.history.state as object), photoViewer: true }, '');
    }
    const onPop = () => {
      closedByBack.current = true;
      closeFn.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      // Closed with ✕ or Esc: drop the step we added (a moment later, see above).
      if (!closedByBack.current) {
        pendingBack = setTimeout(() => {
          pendingBack = null;
          window.history.back();
        }, 0);
      }
    };
  }, []);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const el = strip.current;
    if (el) el.scrollLeft = start * el.clientWidth;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeFn.current();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
      // aria-modal: Tab stays inside the viewer instead of moving through the page behind it.
      if (e.key === 'Tab') trapTab(e, dialogRef.current);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      html.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function go(dir: -1 | 1) {
    const el = strip.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  }

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="animate-fade-in fixed inset-0 z-[70] flex flex-col bg-black text-white"
    >
      <div className="flex h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center gap-2 px-2 pt-[env(safe-area-inset-top)]">
        <button
          ref={closeRef}
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex size-11 items-center justify-center rounded-full hover:bg-white/10"
        >
          <X className="size-6" />
        </button>
        {photos.length > 1 && (
          <p className="flex-1 text-center text-sm font-medium tabular-nums" aria-live="polite">
            {index + 1} / {photos.length}
          </p>
        )}
        <span className="size-11" aria-hidden />
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={strip}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
          className="flex h-full snap-x snap-mandatory scrollbar-none overflow-x-auto"
        >
          {photos.map((p, i) => (
            // A tap beside the photo (on the dark part) closes, like other viewers.
            <div
              key={p.key}
              onClick={(e) => e.target === e.currentTarget && onClose()}
              className="flex h-full w-full shrink-0 snap-center items-center justify-center p-2 sm:p-6"
            >
              <img
                src={p.sizes.lg ?? p.url}
                srcSet={imageSrcSet(p)}
                sizes="100vw"
                alt={photos.length > 1 ? `${alt} (${i + 1} of ${photos.length})` : alt}
                className="max-h-full max-w-full rounded-lg object-contain select-none"
                draggable={false}
                decoding="async"
              />
            </div>
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <ArrowButton side="left" disabled={index === 0} onClick={() => go(-1)} />
            <ArrowButton side="right" disabled={index >= photos.length - 1} onClick={() => go(1)} />
          </>
        )}
      </div>

      {link && (
        <div className="flex shrink-0 justify-center px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Link
            href={link.href}
            onClick={(e) => {
              // New tab or window: leave it to the browser.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              // Don't step back on close: the new page takes the viewer's step instead.
              closedByBack.current = true;
              router.replace(link.href);
            }}
            className="flex h-11 items-center rounded-full bg-white px-6 font-semibold text-black hover:bg-white/90"
          >
            {link.label}
          </Link>
        </div>
      )}
    </div>,
    document.body,
  );
}

function ArrowButton({
  side,
  disabled,
  onClick,
}: {
  side: 'left' | 'right';
  disabled: boolean;
  onClick: () => void;
}) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={side === 'left' ? 'Previous photo' : 'Next photo'}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-0 md:flex',
        side === 'left' ? 'left-4' : 'right-4',
      )}
    >
      <Icon className="size-6" />
    </button>
  );
}

/** Keeps Tab and Shift+Tab cycling through the enabled buttons and links inside `box`. */
function trapTab(e: KeyboardEvent, box: HTMLElement | null) {
  if (!box) return;
  const focusable = [
    ...box.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
  ].filter((el) => el.offsetParent !== null);
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!first || !last) return;
  const active = document.activeElement;
  if (e.shiftKey && (active === first || !box.contains(active))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (active === last || !box.contains(active))) {
    e.preventDefault();
    first.focus();
  }
}
