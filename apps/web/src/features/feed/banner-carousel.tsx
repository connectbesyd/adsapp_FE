'use client';

import { type BannerList, imageSrcSet } from '@adsapp/shared';
import { PAGE_WIDE } from '@/lib/image-sizes';
import { Img, Skeleton } from '@adsapp/ui';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

type Banner = BannerList['banners'][number];

/** How long a banner stays before the next one slides in. */
const STAY_MS = 5000;
/** The first one moves on sooner, so the strip is seen moving when Home opens (owner, 31 Dec 2026). */
const FIRST_STAY_MS = 2500;
/** No scroll event for this long means the strip has come to rest. */
const REST_MS = 150;

/**
 * Area banners first, moving on their own (U-04). Order comes from the server. One at a time at the
 * home header's full width, edge to edge with no gap between them (owner, 25 Dec 2026).
 *
 * They loop in both directions: the list is drawn twice, and when the strip rests on the very first
 * or very last card it jumps, unseen, to that banner's copy in the other half.
 */
export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const track = useRef<HTMLDivElement>(null);
  const count = banners.length;

  useEffect(() => {
    const el = track.current;
    if (!el || count < 2) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rest: number | undefined;
    let stay: number | undefined;
    let moved = false;

    // One card.
    const step = () => {
      const [first, second] = Array.from(el.children as HTMLCollectionOf<HTMLElement>);
      return first && second ? second.offsetLeft - first.offsetLeft : 0;
    };
    // Someone is moving through the banners with the keyboard: leave the strip where they are.
    const inUse = () => el.querySelector(':focus-visible') !== null;

    const loop = () => {
      const size = step();
      if (!size || inUse()) return;
      const index = Math.round(el.scrollLeft / size);
      if (Math.abs(el.scrollLeft - index * size) > 2) return; // held between two cards
      const twin = index === 0 ? count : index === 2 * count - 1 ? count - 1 : index;
      if (twin !== index) el.scrollTo({ left: twin * size, behavior: 'instant' });
    };
    const advance = () => {
      wait();
      const size = step();
      // Scrolled past, or in a background tab: nothing to show, so do no work.
      if (!size || inUse() || document.hidden || el.getBoundingClientRect().bottom <= 0) return;
      el.scrollTo({ left: (Math.round(el.scrollLeft / size) + 1) * size, behavior: 'smooth' });
    };
    const wait = () => {
      window.clearTimeout(stay);
      if (!reduce) stay = window.setTimeout(advance, moved ? STAY_MS : FIRST_STAY_MS);
    };
    // A swipe also starts the wait again, so a banner never moves on right after it.
    const onScroll = () => {
      // The unseen jump below also scrolls; it is not a move.
      if (el.scrollLeft !== start) moved = true;
      window.clearTimeout(rest);
      rest = window.setTimeout(loop, REST_MS);
      wait();
    };

    loop();
    const start = el.scrollLeft;
    wait();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(rest);
      window.clearTimeout(stay);
      el.removeEventListener('scroll', onScroll);
    };
  }, [count]);

  if (count === 0) return null;
  const cards = count > 1 ? [...banners, ...banners] : banners;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Offers in your area"
    >
      <div
        ref={track}
        // Fills the header's white block; on phones the search box above keeps a small gap.
        className="flex snap-x snap-mandatory scrollbar-none overflow-x-auto max-md:mt-2"
      >
        {cards.map((b, i) => {
          const copy = i >= count;
          return (
            <Link
              key={copy ? `${b.id}-copy` : b.id}
              href={b.offerId ? `/s/${b.shopSlug}/offers/${b.offerId}` : `/s/${b.shopSlug}`}
              className="w-full shrink-0 snap-start"
              aria-label={`Banner ${(i % count) + 1} of ${count}`}
              // Screen readers and the Tab key meet each banner once.
              aria-hidden={copy || undefined}
              tabIndex={copy ? -1 : undefined}
            >
              <Img
                src={b.image.url}
                srcSet={imageSrcSet(b.image)}
                sizes={PAGE_WIDE}
                alt=""
                // The first banner is the first big picture on the page; the rest wait for it.
                loading={i % count === 0 ? 'eager' : 'lazy'}
                fetchPriority={i % count === 0 ? 'high' : 'low'}
                // A little taller than the 8:3 upload, so 5% is cut from each side.
                className="aspect-[12/5] w-full object-cover"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** The strip's place while the banners load: the same height, so nothing under it moves. */
export function BannerSkeleton() {
  return (
    <div className="max-md:mt-2" aria-hidden>
      <Skeleton className="aspect-[12/5] w-full rounded-none" />
    </div>
  );
}
