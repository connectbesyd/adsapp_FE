'use client';

import { cn } from '@adsapp/ui';
import { Heart } from 'lucide-react';

/**
 * The heart and like count (U-29). State comes from `useLike`.
 * `round` is the grey circle that sits next to Share in a card header (the
 * prototype); it widens into a pill when there are likes to count.
 */
export function LikeButton({
  liked,
  likeCount,
  onToggle,
  variant = 'plain',
  className,
}: {
  liked: boolean;
  likeCount: number;
  onToggle: () => void;
  variant?: 'plain' | 'round';
  className?: string;
}) {
  const round = variant === 'round';
  return (
    <button
      type="button"
      aria-pressed={liked}
      onClick={onToggle}
      className={cn(
        'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 font-semibold transition-colors',
        round
          ? cn(
              'rounded-full text-sm',
              liked ? 'bg-accent-soft hover:bg-accent-soft/70' : 'bg-canvas hover:bg-canvas-hover',
              likeCount > 0 ? 'px-3.5' : 'px-0',
            )
          : 'rounded-control hover:bg-subtle px-2 text-sm',
        // Brand pink when liked: the heart in Hot Pink, the count in the darker pink that small text needs.
        liked ? 'text-accent-ink' : 'text-ink',
        className,
      )}
    >
      <Heart
        className={cn(
          round ? 'size-5' : 'size-6',
          'transition-transform',
          liked && 'text-accent scale-110 fill-current',
        )}
        aria-hidden
      />
      {/* Named "Like, 3 likes": the visible count is part of the name, aria-pressed says if it's liked. */}
      <span className="sr-only">{likeCount > 0 ? 'Like, ' : 'Like'}</span>
      {likeCount > 0 && <span>{likeCount.toLocaleString('en-IN')}</span>}
      {likeCount > 0 && <span className="sr-only">{likeCount === 1 ? ' like' : ' likes'}</span>}
    </button>
  );
}
