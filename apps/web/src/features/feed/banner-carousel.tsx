'use client';

import { type BannerList, imageSrcSet } from '@adsapp/shared';
import { PAGE_WIDE } from '@/lib/image-sizes';
import { cn, Img } from '@adsapp/ui';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

type Banner = BannerList['banners'][number];

/** Area banners first, rotating (U-04). Order comes from the server. */
export function BannerCarousel({ banners, className }: { banners: Banner[]; className?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length < 2) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const id = window.setInterval(() => {
      const el = track.current;
      if (!el) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % banners.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    }, 5000);
    return () => window.clearInterval(id);
  }, [banners.length]);

  if (banners.length === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Offers in your area"
      // The banner itself is the card (17 Dec 2026): no white frame around it.
      className={cn(
        'rounded-card relative overflow-hidden shadow-[0_2px_10px_rgb(0_0_0/0.10)]',
        className,
      )}
    >
      <div className="relative">
        <div
          ref={track}
          className="flex snap-x snap-mandatory scrollbar-none overflow-x-auto"
          onScroll={(e) =>
            setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
          }
        >
          {banners.map((b, i) => (
            <Link
              key={b.id}
              href={b.offerId ? `/s/${b.shopSlug}/offers/${b.offerId}` : `/s/${b.shopSlug}`}
              className="w-full shrink-0 snap-center"
              aria-label={`Banner ${i + 1} of ${banners.length}`}
            >
              <Img
                src={b.image.url}
                srcSet={imageSrcSet(b.image)}
                sizes={PAGE_WIDE}
                alt=""
                className="aspect-[8/3] w-full object-cover"
              />
            </Link>
          ))}
        </div>
        {banners.length > 1 && (
          <div
            className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/35 px-2 py-1.5 backdrop-blur-sm"
            aria-hidden
          >
            {banners.map((b, i) => (
              <span
                key={b.id}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/60',
                )}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
