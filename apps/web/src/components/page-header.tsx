'use client';

import { cn } from '@adsapp/ui';
import { createContext, type ReactNode, useContext } from 'react';
import { BackButton } from './back-button';

/**
 * True inside the customer app (AppShell). There a page's header is one white card with a round
 * grey back button, on every screen (owner, 30 Dec 2026: the "Order online" header for all inner
 * pages). On phones it runs edge to edge in place of the app's top bar: globals.css hides that
 * on any page that has one (`data-page-header`). The shop dashboard keeps its plain title row.
 */
export const PageBarContext = createContext(false);

/**
 * Title row for pages: back button (on every page but the main tabs),
 * title, subtitle, actions. `back` sets where it goes when there is no
 * earlier page in this tab; `back={false}` hides it. Search and chips go in `below`.
 * `subtitle` is for live facts only (a date, "3 unread", the shop's name), never a sentence about
 * what the page is for (owner, 30 Dec 2026).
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
  back?: { href: string; label: string } | false;
  actions?: ReactNode;
  /** Search box, chips: in the same white block, under the title. */
  below?: ReactNode;
  className?: string;
}) {
  const bar = useContext(PageBarContext);
  return (
    <div
      data-page-header={bar ? '' : undefined}
      className={cn(
        'flex flex-col gap-3',
        // Phones: one white block, edge to edge: back button, title, then search and chips.
        bar &&
          'max-sm:bg-surface max-sm:-mx-3 max-sm:-mt-3 max-sm:px-4 max-sm:pt-[calc(env(safe-area-inset-top)+0.75rem)] max-sm:pb-3',
        bar && 'sm:bg-surface sm:rounded-card sm:gap-4 sm:p-5',
        className,
      )}
    >
      <div className={cn('flex flex-wrap items-center gap-3 pt-4 sm:pt-0', bar && 'max-sm:pt-0')}>
        {back !== false && (
          <BackButton fallback={back?.href} label={back?.label} onCanvas={!bar} />
        )}
        {/* A least width, so on a narrow phone the actions wrap below instead of squeezing the
            title. Less beside the app's back button, so one button still fits at 390 px. */}
        <div className={cn('flex min-w-48 flex-1 flex-col', bar && 'max-sm:min-w-36')}>
          <h1 className="text-lg leading-6 font-extrabold sm:text-[22px] sm:leading-7">{title}</h1>
          {subtitle && <div className="text-muted text-sm">{subtitle}</div>}
        </div>
        {actions && (
          <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
      {below && <div className="flex flex-col gap-3">{below}</div>}
    </div>
  );
}

/** Blue "+ Post a video" button for a header's right side; a small pill on phones (22 Dec 2026). */
export const HEADER_ADD =
  'rounded-control bg-primary hover:bg-primary-hover inline-flex h-11 items-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-white max-sm:h-9 max-sm:gap-1.5 max-sm:rounded-[8px] max-sm:px-3 pointer-coarse:max-sm:h-10';

/** Round grey button for a header's right side (map, add). */
export const HEADER_ROUND =
  'bg-canvas hover:bg-canvas-hover text-ink flex size-11 shrink-0 items-center justify-center rounded-full transition-colors [&_svg]:size-5';

/** "1 shop taking tokens": a small grey label between white sections. */
export function SectionBand({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn('text-muted px-1 text-sm font-medium max-sm:-mx-3 max-sm:px-4', className)}
      aria-live="polite"
    >
      {children}
    </p>
  );
}
