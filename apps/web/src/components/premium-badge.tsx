import { cn } from '@adsapp/ui';
import { Crown } from 'lucide-react';

/**
 * The "Premium" label on offer posts of shops whose package has it (Premium
 * packages by default; `offer.premium`, set per package by the super admin).
 * `iconOnly`: just the crown in a round chip, next to a shop's name (shop list, 21 Dec 2026).
 */
export function PremiumBadge({ className, iconOnly }: { className?: string; iconOnly?: boolean }) {
  if (iconOnly) {
    return (
      <span
        role="img"
        aria-label="Premium"
        title="Premium"
        className={cn(
          'inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
          className,
        )}
      >
        <Crown className="size-3.5" fill="currentColor" aria-hidden />
      </span>
    );
  }
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-full bg-amber-100 px-2 text-xs font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
        className,
      )}
    >
      <Crown className="size-3.5" aria-hidden />
      Premium
    </span>
  );
}
