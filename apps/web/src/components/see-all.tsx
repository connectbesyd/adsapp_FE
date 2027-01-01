import { cn } from '@adsapp/ui';
import Link from 'next/link';

/** Small blue text in the middle; the negative margin keeps a tall tap area from adding space. */
export const SEE_ALL =
  'text-primary-ink mx-auto -mb-2 flex min-h-11 w-fit items-center px-4 text-sm font-semibold hover:underline';

/**
 * "See all" under a short list (owner, 30 Dec 2026): always small blue text at the bottom of the
 * list, never a big button and never beside the title. `what` completes it for screen readers.
 */
export function SeeAll({
  href,
  what,
  onClick,
  className,
}: {
  href: string;
  /** "events near you": read out as "See all events near you". */
  what: string;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={`See all ${what}`}
      className={cn(SEE_ALL, className)}
    >
      See all
    </Link>
  );
}
