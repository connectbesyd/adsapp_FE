import { cn } from '@adsapp/ui';
import { Crown } from 'lucide-react';

/**
 * The "Premium" label on offer posts of shops whose package has it (Premium
 * packages by default; `offer.premium`, set per package by the super admin).
 */
export function PremiumBadge({ className }: { className?: string }) {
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
