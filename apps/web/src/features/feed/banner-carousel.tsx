'use client';

import { type BannerList, imageSrcSet } from '@adsapp/shared';
import { PAGE_WIDE } from '@/lib/image-sizes';
import { cn, Img, Skeleton } from '@adsapp/ui';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

type Banner = BannerList['banners'][number];

/**
 * Area banners first, moving on their own (U-04). Order comes from the server. Rounded cards in a
 * white strip, one at a time with the next one peeking in from the right (owner, 23 Dec 2026).
 */
export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (banners.length < 2) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const id = window.setInterval(() => {
      const el = track.current;
      const [first, second] = el ? Array.from(el.children as HTMLCollectionOf<HTMLElement>) : [];
      if (!el || !first || !second) return;
      // Scrolled past, or in a background tab: nothing to show, so do no work.
      if (document.hidden || el.getBoundingClientRect().bottom <= 0) return;
      // One card and its gap; past the last card, back to the first.
      const step = second.offsetLeft - first.offsetLeft;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      const next = atEnd ? 0 : Math.round(el.scrollLeft / step) + 1;
      el.scrollTo({ left: next * step, behavior: 'smooth' });
    }, 5000);
    return () => window.clearInterval(id);
  }, [banners.length]);

  if (banners.length === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Offers in your area"
      // Joined to the categories above and the filters below: no gaps (the -mt cancels the
      // page's), and as wide as the header.
      className="bg-surface relative -mt-3 max-md:mx-[calc(50%-50vw)] sm:-mt-4"
    >
      <div
        ref={track}
        className="flex snap-x snap-mandatory scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 py-3"
      >
        {banners.map((b, i) => (
          <Link
            key={b.id}
            href={b.offerId ? `/s/${b.shopSlug}/offers/${b.offerId}` : `/s/${b.shopSlug}`}
            className={cn(
              'shrink-0 snap-start overflow-hidden rounded-[16px]',
              banners.length > 1 ? 'w-[calc(100%-1.75rem)]' : 'w-full',
            )}
            aria-label={`Banner ${i + 1} of ${banners.length}`}
          >
            <Img
              src={b.image.url}
              srcSet={imageSrcSet(b.image)}
              sizes={PAGE_WIDE}
              alt=""
              // The first banner is the first big picture on the page; the rest wait for it.
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'low'}
              // A little taller than the 8:3 upload, so 5% is cut from each side.
              className="aspect-[12/5] w-full object-cover"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}

/** The strip's place while the banners load: the same height, so nothing under it moves. */
export function BannerSkeleton() {
  return (
    <div className="bg-surface -mt-3 px-4 py-3 max-md:mx-[calc(50%-50vw)] sm:-mt-4" aria-hidden>
      <Skeleton className="aspect-[12/5] w-[calc(100%-1.75rem)] rounded-[16px]" />
    </div>
  );
}
