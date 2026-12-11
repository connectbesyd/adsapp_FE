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
      aria-label={liked ? 'Unlike' : 'Like'}
      onClick={onToggle}
      className={cn(
        'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 font-semibold transition-colors',
        round
          ? cn('bg-canvas rounded-full text-sm hover:bg-canvas-hover', likeCount > 0 ? 'px-3.5' : 'px-0')
          : 'rounded-control px-2 text-[15px] hover:bg-subtle',
        liked ? 'text-danger' : 'text-ink',
        className,
      )}
    >
      <Heart
        className={cn(round ? 'size-5' : 'size-6', 'transition-transform', liked && 'scale-110 fill-current')}
        aria-hidden
      />
      {likeCount > 0 && <span>{likeCount.toLocaleString('en-IN')}</span>}
      <span className="sr-only">{likeCount === 1 ? 'like' : 'likes'}</span>
    </button>
  );
}
