'use client';

import { Button, Card, cn, EmptyState, ErrorState, Skeleton } from '@adsapp/ui';
import Link from 'next/link';
import { type ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right';
  className?: string;
}

/** Admin tables: loading, empty and error states, cursor "Load more" (PRD §8 "Done"). */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  state = 'ready',
  empty = 'Nothing here.',
  onRetry,
  onRowClick,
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
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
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
  if (state === 'loading') {
    return (
      <Card className="flex flex-col gap-2 p-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </Card>
    );
  }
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
        <EmptyState title={empty} />
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-[14px]">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-subtle text-left text-[13px] text-muted">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn('px-4 py-2.5 font-semibold whitespace-nowrap', c.align === 'right' && 'text-right')}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const href = rowHref?.(r);
              return (
                <tr
                  key={rowKey(r)}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(r) : undefined}
                  tabIndex={onRowClick && !href ? 0 : undefined}
                  className={cn(
                    'border-t border-line align-top',
                    (onRowClick || href) && 'cursor-pointer hover:bg-subtle',
                    href && 'relative has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-primary',
                  )}
                >
                  {columns.map((c, i) => (
                    <td key={c.key} className={cn('px-4 py-3', c.align === 'right' && 'text-right tabular-nums', c.className)}>
                      {href && i === 0 ? (
                        <Link href={href} className="block after:absolute after:inset-0 focus-visible:outline-none">
                          {c.cell(r)}
                        </Link>
                      ) : (
                        c.cell(r)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <div className="border-t border-line p-3 text-center">
          <Button variant="ghost" loading={loadingMore} onClick={onLoadMore}>
            Load more
          </Button>
        </div>
      )}
    </Card>
  );
}

/** Filters sit in one row above the table they scope. */
export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end gap-3">{children}</div>;
}
