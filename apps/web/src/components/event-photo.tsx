import { imageSrcSet, type Media, PHOTO_SHAPE_RATIO, type PhotoShape } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { CalendarDays } from '@/components/solid-icons';

/**
 * In a side-scrolling row every picture is equally tall and as wide as its shape needs, so the
 * titles line up. A 16:9 picture is then 338 px wide on phones and 427 px from `sm`.
 */
const ROW_SIZES: Record<PhotoShape, string> = {
  tall: '(min-width: 640px) 192px, 152px',
  square: '(min-width: 640px) 240px, 190px',
  wide: '(min-width: 640px) 427px, 338px',
};
const LOOK = {
  row: 'h-[190px] max-w-[338px] rounded-xl sm:h-60 sm:max-w-[427px]',
  thumb: 'w-[72px] rounded-[8px]',
};

/**
 * An event's picture in its own shape, never cut (owner, 30 Dec 2026): `row` for a side-scrolling
 * row, `thumb` for a small one in a list. `shape` (the event's `photoShape`) holds its place until
 * it loads; from then on the picture's real shape counts.
 */
export function EventPhoto({
  photo,
  shape = 'tall',
  size,
}: {
  photo: Media | null | undefined;
  shape?: PhotoShape;
  size: 'row' | 'thumb';
}) {
  const ratio = PHOTO_SHAPE_RATIO[shape];
  if (!photo)
    return (
      <span
        className={cn('bg-subtle flex shrink-0 items-center justify-center', LOOK[size])}
        style={{ aspectRatio: ratio }}
      >
        <CalendarDays className="text-muted size-8" aria-hidden />
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- CDN image
    <img
      src={photo.sizes.sm}
      srcSet={size === 'row' ? imageSrcSet(photo) : undefined}
      sizes={size === 'row' ? ROW_SIZES[shape] : undefined}
      alt=""
      loading="lazy"
      decoding="async"
      className={cn(
        'bg-subtle shrink-0 self-start object-cover',
        size === 'row' && 'w-auto',
        LOOK[size],
      )}
      style={{ aspectRatio: `auto ${ratio}` }}
    />
  );
}
