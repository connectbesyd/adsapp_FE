'use client';

import { Button, cn } from '@adsapp/ui';
import { Bookmark } from 'lucide-react';

/**
 * The bookmark (U-39): saves an offer or shop to Profile → Saved. State comes
 * from `useSave`. `round` sits next to the heart in a card's action row,
 * `plain` next to the heart on a page, `button` is a labelled button.
 */
export function SaveButton({
  what,
  saved,
  onToggle,
  variant = 'plain',
  className,
}: {
  /** Names the button for screen readers ("Save offer"); `aria-pressed` says whether it's saved. */
  what: 'offer' | 'shop';
  saved: boolean;
  onToggle: () => void;
  variant?: 'plain' | 'round' | 'button';
  className?: string;
}) {
  const icon = (size: string) => (
    <Bookmark
      className={cn(size, 'transition-transform', saved && 'scale-110 fill-current')}
      aria-hidden
    />
  );
  if (variant === 'button') {
    return (
      <Button
        variant={saved ? 'soft' : 'outline'}
        aria-pressed={saved}
        aria-label={`Save ${what}`}
        leftIcon={icon('size-4')}
        onClick={onToggle}
        className={className}
      >
        {saved ? 'Saved' : 'Save'}
      </Button>
    );
  }
  const round = variant === 'round';
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${what}`}
      onClick={onToggle}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center transition-colors',
        round
          ? cn(
              'rounded-full',
              saved
                ? 'bg-primary-soft hover:bg-primary-soft-hover'
                : 'bg-canvas hover:bg-canvas-hover',
            )
          : 'rounded-control hover:bg-subtle',
        // Brand blue when saved (the heart beside it turns pink).
        saved ? 'text-primary dark:text-primary-ink' : 'text-ink',
        className,
      )}
    >
      {icon(round ? 'size-5' : 'size-6')}
    </button>
  );
}
