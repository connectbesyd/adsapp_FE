'use client';

import { REDEMPTION_LIST, type Redemption, type RedemptionList } from '@adsapp/shared';
import {
  Avatar,
  Badge,
  Button,
  Card,
  cn,
  ErrorState,
  Pagination,
  SearchInput,
  Spinner,
} from '@adsapp/ui';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { SEE_ALL } from '@/components/see-all';
import { date, time } from '@/lib/format';

/** How many rows show before "See all" opens the numbered pages. */
const SHORT = 5;

const istDate = (iso: string | number) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

/** "Today", "Yesterday" or the date, in India time. */
function dayLabel(iso: string): string {
  const day = istDate(iso);
  if (day === istDate(Date.now())) return 'Today';
  if (day === istDate(Date.now() - 86_400_000)) return 'Yesterday';
  return date(iso, false);
}

function byDay(rows: Redemption[]): { label: string; rows: Redemption[] }[] {
  const groups: { label: string; rows: Redemption[] }[] = [];
  for (const r of rows) {
    const label = dayLabel(r.redeemedAt);
    const last = groups.at(-1);
    if (last?.label === label) last.rows.push(r);
    else groups.push({ label, rows: [r] });
  }
  return groups;
}

/**
 * The shop's redemptions, grouped by day, under the scanner (owner, 29 Dec 2026): the last
 * five until "See all", then every one in numbered pages. The search box looks through all of
 * them on the server and shows its results in pages too.
 */
export function RedemptionsList({
  data,
  error,
  onRetry,
  search,
  onSearch,
  onPage,
  fetching = false,
}: {
  /** Undefined while the first page loads. */
  data?: RedemptionList;
  error: boolean;
  onRetry: () => void;
  search: string;
  onSearch: (q: string) => void;
  onPage: (page: number) => void;
  /** Another page or search is loading; the last one stays on screen meanwhile. */
  fetching?: boolean;
}) {
  const [all, setAll] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const searching = search.trim() !== '';
  const paged = all || searching;
  const rows = data ? (paged ? data.redemptions : data.redemptions.slice(0, SHORT)) : [];
  const first = data ? (data.page - 1) * REDEMPTION_LIST.PAGE_SIZE + 1 : 0;

  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-6">
      <div
        ref={top}
        className="flex scroll-mt-20 flex-wrap items-center gap-x-4 gap-y-3 lg:scroll-mt-28"
      >
        <h2 className="text-ink text-base font-semibold">
          {paged ? 'All redemptions' : 'Recent redemptions'}
        </h2>
        <SearchInput
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          onClear={() => onSearch('')}
          placeholder="Search name, offer or code"
          aria-label="Search redemptions"
          maxLength={100}
          className="order-last sm:order-none sm:ml-auto sm:max-w-sm"
        />
      </div>

      {!data || (fetching && rows.length === 0) ? (
        error ? (
          <ErrorState onRetry={onRetry} />
        ) : (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        )
      ) : (
        <div
          className={cn('flex flex-col gap-4 transition-opacity', fetching && 'opacity-60')}
          aria-busy={fetching}
        >
          {rows.length === 0 ? (
            <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
              <p className="text-muted text-sm">
                {searching ? 'No redemptions match.' : 'None yet. Redeemed coupons show here.'}
              </p>
              {searching && (
                <Button variant="outline" size="sm" onClick={() => onSearch('')}>
                  Clear search
                </Button>
              )}
            </div>
          ) : (
            byDay(rows).map((g) => (
              <section key={g.label} className="flex flex-col">
                <h3 className="text-muted text-xs font-semibold tracking-wide uppercase">
                  {g.label}
                </h3>
                <ul className="divide-line flex flex-col divide-y">
                  {g.rows.map((r) => (
                    <Row key={r.claimId} r={r} />
                  ))}
                </ul>
              </section>
            ))
          )}
          {paged && data.total > 0 && (
            <div className="border-line flex flex-col items-center gap-3 border-t pt-4 sm:flex-row sm:justify-between">
              <p role="status" className="text-muted text-sm tabular-nums">
                {rows.length > 0 && `${first}–${first + rows.length - 1} of `}
                {data.total.toLocaleString('en-IN')}
              </p>
              <Pagination
                label="Redemption pages"
                page={data.page}
                pages={data.pages}
                onPage={(p) => {
                  onPage(p);
                  top.current?.scrollIntoView({ block: 'start' });
                }}
              />
            </div>
          )}
          {!searching && data.total > SHORT && (
            <button
              type="button"
              onClick={() => {
                if (all) {
                  onPage(1);
                  top.current?.scrollIntoView({ block: 'start' });
                }
                setAll(!all);
              }}
              className={cn(SEE_ALL, '-mt-2')}
            >
              {all ? 'Show less' : 'See all'}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

function Row({ r }: { r: Redemption }) {
  return (
    <li className="flex gap-3 py-3">
      <Avatar name={r.customerFirstName ?? '?'} size="md" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <p className="text-ink truncate font-semibold">{r.customerFirstName ?? 'A customer'}</p>
          <Badge tone="primary" className="shrink-0 uppercase">
            {r.discountLabel}
          </Badge>
          <span className="text-muted ml-auto shrink-0 text-sm">{time(r.redeemedAt)}</span>
        </div>
        <p className="text-ink truncate text-sm">{r.offerTitle}</p>
        <p className="text-muted text-xs">
          Code <span className="text-ink font-mono font-semibold">{r.code}</span>
          {r.order ? (
            // Used by the customer at checkout, not at the counter (30 Dec 2026).
            <>
              {' · Used on '}
              <Link
                href={`/shop/orders/${r.order.id}`}
                className="text-primary-ink font-semibold hover:underline"
              >
                online order #{r.order.number}
              </Link>
            </>
          ) : (
            // No "by —" when the server has no name for who confirmed it (test report T-11, UX P1-8).
            r.redeemedBy && ` · Redeemed by ${r.redeemedBy}`
          )}
        </p>
      </div>
    </li>
  );
}
