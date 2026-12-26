'use client';

import { Button, Card, cn, EmptyState, ErrorState, Skeleton } from '@adsapp/ui';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right';
  className?: string;
  /**
   * Where the cell goes when the row is a card. The first column is the card's title.
   *   line (default): half the card's width (one row of equal parts on tablets), a small grey label over the value.
   *   aside: top right, next to the title (the status).
   *   full: a row of its own without a label (buttons).
   *   hide: not shown.
   */
  phone?: 'title' | 'line' | 'aside' | 'full' | 'hide';
}

const PHONE = {
  title: '@max-4xl:order-1 @max-4xl:min-w-0 @max-4xl:flex-1',
  aside: '@max-4xl:order-2 @max-4xl:shrink-0',
  line: '@max-4xl:order-4 @max-4xl:flex @max-4xl:w-[calc(50%-6px)] @xl:@max-4xl:w-auto @xl:@max-4xl:min-w-24 @xl:@max-4xl:flex-1 @max-4xl:flex-col @max-4xl:text-sm',
  full: '@max-4xl:order-5 @max-4xl:w-full @max-4xl:pt-1.5 @max-4xl:empty:hidden',
  hide: '@max-4xl:hidden',
} as const;

/**
 * Admin tables, in the look of the user app's Items list: a small grey heading row and roomy
 * rows. Where the table itself is narrower than 56rem (phones, tablets) every row becomes a card. Loading, empty and error states, cursor "Load more"
 * (PRD §8 "Done"). The roles are written out because cards change the display of the table's
 * parts, and browsers then drop what they mean to a screen reader.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  state = 'ready',
  empty = 'Nothing here.',
  emptyBody,
  emptyIcon,
  onRetry,
  rowHref,
  hasMore,
  loadingMore,
  onLoadMore,
  caption,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  state?: 'loading' | 'error' | 'ready';
  empty?: string;
  emptyBody?: ReactNode;
  emptyIcon?: ReactNode;
  onRetry?: () => void;
  /**
   * Each row opens this page. The first cell becomes a real link stretched
   * over the row, so keyboards and "open in new tab" work (UX P1-11).
   */
  rowHref?: (row: T) => string;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  caption?: string;
}) {
  if (state === 'loading') return <RowsSkeleton />;
  if (state === 'error') {
    return (
      <Card>
        <ErrorState onRetry={onRetry} />
      </Card>
    );
  }
  if (rows.length === 0) {
    return (
      <Card>
        <EmptyState icon={emptyIcon} title={empty} body={emptyBody} />
      </Card>
    );
  }
  const head = 'px-4 py-3 text-xs font-bold tracking-wide whitespace-nowrap uppercase first:pl-5 last:pr-5';
  return (
    <Card className="@container overflow-hidden">
      {/* relative: keeps the hidden labels inside, or a wide table would widen the page. */}
      <div className="relative overflow-x-auto">
        <table role="table" className="w-full text-sm @max-4xl:block">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead role="rowgroup" className="bg-subtle text-muted text-left @max-4xl:hidden">
            <tr role="row">
              {columns.map((c) => (
                <th key={c.key} role="columnheader" scope="col" className={cn(head, c.align === 'right' && 'text-right')}>
                  {c.header || <span className="sr-only">Actions</span>}
                </th>
              ))}
              {rowHref && (
                <th role="columnheader" scope="col" className={head}>
                  <span className="sr-only">Open</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody role="rowgroup" className="@max-4xl:block">
            {rows.map((r) => {
              const href = rowHref?.(r);
              return (
                <tr
                  key={rowKey(r)}
                  role="row"
                  className={cn(
                    'border-line border-t @max-4xl:flex @max-4xl:flex-wrap @max-4xl:items-start @max-4xl:gap-x-3 @max-4xl:gap-y-2.5 @max-4xl:p-4 @max-4xl:first:border-t-0',
                    // Ends the title's row, so the first detail never slips in next to the status.
                    '@max-4xl:before:order-3 @max-4xl:before:-mb-2.5 @max-4xl:before:w-full',
                    href &&
                      'hover:bg-subtle has-[a:focus-visible]:outline-primary relative cursor-pointer transition-colors has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2',
                  )}
                >
                  {columns.map((c, i) => {
                    const phone = c.phone ?? (i === 0 ? 'title' : 'line');
                    return (
                      <td
                        key={c.key}
                        role="cell"
                        className={cn(
                          '@4xl:px-4 @4xl:py-3.5 @4xl:first:pl-5 @4xl:last:pr-5',
                          PHONE[phone],
                          c.align === 'right' && 'tabular-nums @4xl:text-right',
                          c.className,
                        )}
                      >
                        {href && i === 0 ? (
                          <Link href={href} className="block after:absolute after:inset-0 focus-visible:outline-none">
                            {c.cell(r)}
                          </Link>
                        ) : phone === 'line' ? (
                          <>
                            <span className="text-muted text-xs @4xl:hidden">{c.header}</span>
                            <div className="min-w-0 break-words @max-4xl:font-medium">{c.cell(r)}</div>
                          </>
                        ) : (
                          c.cell(r)
                        )}
                      </td>
                    );
                  })}
                  {href && (
                    <td role="cell" className="w-10 pr-5 pl-0 @max-4xl:hidden">
                      <ChevronRight className="text-muted ml-auto size-5" aria-hidden />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <div className="border-line border-t p-3 text-center">
          <Button variant="link" loading={loadingMore} onClick={onLoadMore}>
            Load more
          </Button>
        </div>
      )}
    </Card>
  );
}

/** A list on its way: grey rows in the shape of the real ones. */
export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Card className="@container flex flex-col overflow-hidden" role="status">
      <span className="sr-only">Loading</span>
      <div className="bg-subtle h-10 @max-4xl:hidden" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="border-line flex items-center gap-3 border-t p-4 first:border-t-0 @4xl:px-5">
          <Skeleton className="size-11 shrink-0 rounded-[12px]" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/5 rounded-full" />
            <Skeleton className="h-3 w-3/5 rounded-full" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </Card>
  );
}

/** Buttons at the end of a row; on a phone they share the card's width. */
export function RowActions({ children }: { children: ReactNode }) {
  return <div className="relative z-10 flex flex-wrap gap-2 @4xl:flex-nowrap @4xl:justify-end @max-xl:[&>button]:flex-1">{children}</div>;
}
