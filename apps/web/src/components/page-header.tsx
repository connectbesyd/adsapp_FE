'use client';

import { cn } from '@adsapp/ui';
import { createContext, type ReactNode, useContext } from 'react';
import { BackButton } from './back-button';

/**
 * True inside the customer app (AppShell). There, on phones, the page's header takes the place
 * of the app's top bar (owner's design, 21 Dec 2026): a white block, edge to edge, with a plain
 * back arrow, the title in bold, one line under it and round buttons on
 * the right; search and chips can sit in the same block (`below`). globals.css hides the app bar
 * on any page that has one (`data-page-header`). The shop dashboard keeps the old look.
 */
export const PageBarContext = createContext(false);

/**
 * Title row for pages: back button (on every page but the main tabs),
 * title, subtitle, actions. `back` sets where it goes when there is no
 * earlier page in this tab; `back={false}` hides it.
 *
 * `card` (owner's "Book a token, skip the queue" design, 27 Dec 2026): the title, search and chips
 * are one white card on every screen, with a round grey back button and no grey strip on phones.
 */
export function PageHeader({
  title,
  subtitle,
  back,
  actions,
  below,
  card = false,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { href: string; label: string } | false;
  actions?: ReactNode;
  /** Search box, chips: in the header's white block on phones, under the title everywhere. */
  below?: ReactNode;
  card?: boolean;
  className?: string;
}) {
  const bar = useContext(PageBarContext);
  return (
    <div
      data-page-header={bar ? '' : undefined}
      className={cn(
        'flex flex-col gap-3',
        // Phones: one white block, edge to edge, as in the owner's "Book a token" mockup
        // (22 Dec 2026): back arrow, title, then search and chips.
        bar &&
          'max-sm:bg-surface max-sm:-mx-3 max-sm:-mt-3 max-sm:gap-3 max-sm:px-4 max-sm:pt-[calc(env(safe-area-inset-top)+0.75rem)] max-sm:pb-3',
        card && 'sm:bg-surface sm:rounded-card sm:gap-4 sm:p-5',
        className,
      )}
    >
      <div
        className={cn(
          'flex flex-wrap items-center gap-3 pt-4 sm:pt-0',
          bar && 'max-sm:gap-0 max-sm:pt-0',
        )}
      >
        {back !== false && (
          <BackButton
            fallback={back?.href}
            label={back?.label}
            // Phones: a plain arrow just left of the title (owner's mockup).
            className={cn(
              card
                ? 'bg-canvas hover:bg-canvas-hover size-9 max-sm:mr-3 pointer-coarse:size-11 [&_svg]:size-5'
                : bar && 'max-sm:-ml-3 max-sm:bg-transparent',
            )}
          />
        )}
        {/* At least 12rem, so on a narrow phone the actions wrap below instead of squeezing the title. */}
        <div className="flex min-w-48 flex-1 flex-col">
          <h1 className="text-lg leading-6 font-extrabold sm:text-[22px] sm:leading-7">{title}</h1>
          {subtitle && <div className="text-muted text-sm">{subtitle}</div>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {bar && below && !card && (
        // Phones: a small grey strip, edge to edge, between the title part and the search/chips,
        // so they read as two white blocks (22 Dec 2026), with 12 px of white on each side.
        <div aria-hidden className="bg-canvas -mx-4 hidden h-2 max-sm:block" />
      )}
      {below && (
        // Tighter on phones (22 Dec 2026): 6 px between the search and the chips.
        <div className={cn('flex flex-col gap-3', bar && !card && 'max-sm:gap-1.5')}>{below}</div>
      )}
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
