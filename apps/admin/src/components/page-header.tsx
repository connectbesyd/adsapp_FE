import { cn } from '@adsapp/ui';
import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode } from 'react';

/**
 * Title row for every page, the same as the user app's: back button, title, one line under it,
 * actions on the right; search and chips go in `below`. On phones it is one white block, edge to
 * edge, right under the app bar. A page with a back button is opened from a list, so there the
 * block takes the app bar's place (globals.css hides the bar on `data-page-header`).
 */
export function PageHeader({
  title,
  subtitle,
  back,
  actions,
  below,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  /** Search box, chips, tabs. */
  below?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-page-header={back ? '' : undefined}
      className={cn(
        'flex flex-col gap-3 sm:gap-4',
        'max-sm:bg-surface max-sm:-mx-3 max-sm:-mt-3 max-sm:px-4 max-sm:pb-3',
        back ? 'max-sm:pt-[calc(env(safe-area-inset-top)+0.75rem)]' : 'max-sm:pt-1',
        className,
      )}
    >
      <div className={cn('flex flex-wrap items-center gap-3', back && 'max-sm:gap-x-0')}>
        {back && (
          <Link
            href={back.href}
            aria-label={back.label}
            title={back.label}
            className="bg-surface hover:bg-subtle flex size-11 shrink-0 items-center justify-center rounded-full max-sm:-ml-3"
          >
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
        )}
        {/* At least 12rem, so on a narrow phone the actions wrap below instead of squeezing the title. */}
        <div className="flex min-w-48 flex-1 flex-col">
          <h1 className="text-lg leading-6 font-extrabold break-words sm:text-[22px] sm:leading-7">{title}</h1>
          {subtitle && <div className="text-muted text-sm">{subtitle}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {below && (
        <>
          {/* Phones: a small grey strip, so title and filters read as two white blocks. */}
          <div aria-hidden className="bg-canvas -mx-4 hidden h-2 max-sm:block" />
          <div className="flex flex-col gap-3">{below}</div>
        </>
      )}
    </div>
  );
}

/**
 * Filters that live in a view below the header (Creators has one set per view). On phones they
 * join the header's white block; elsewhere this is a plain box.
 */
export function HeaderMore({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('max-sm:bg-surface max-sm:-mx-3 max-sm:-mt-4 max-sm:px-4 max-sm:pb-3', className)}>{children}</div>;
}

/** "Waiting to go live (3)": a small grey label between white sections. */
export function SectionBand({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn('text-muted px-1 text-sm font-semibold', className)}>{children}</h2>;
}
