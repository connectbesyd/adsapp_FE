'use client';

import {
  type AdminCreator,
  type AdminCreatorEarnings,
  adminCreatorEarningsSchema,
  type CreatorEarningStatus,
} from '@adsapp/shared';
import { Badge, type BadgeTone, Button, EmptyState, ErrorState, Sheet, Spinner } from '@adsapp/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { IndianRupee } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { date, rupees } from '@/lib/format';

const TONE: Record<CreatorEarningStatus, BadgeTone> = {
  pending: 'warning',
  earned: 'success',
  cancelled: 'neutral',
};

/**
 * A creator's shares of referred shops' first package payments, newest first
 * (decided 22 Dec 2026). Pending = the owner's 48-hour cancel-and-refund window
 * is open or a refund waits for the super admin; cancelled = refunded.
 */
export function CreatorEarningsSheet({
  creator,
  onClose,
}: {
  creator: AdminCreator | null;
  onClose: () => void;
}) {
  const id = creator?.id;
  const list = useInfiniteQuery({
    queryKey: ['creator-earnings', id],
    enabled: Boolean(id),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      adminApi.get<AdminCreatorEarnings>(`/admin/creators/${id}/earnings`, {
        query: { page: pageParam },
        schema: adminCreatorEarningsSchema,
      }),
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
  });
  const first = list.data?.pages[0];
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Sheet
      open={creator !== null}
      onClose={onClose}
      title={`Shop shares · ${creator?.name ?? 'Creator'}`}
      description="Their % of each referred shop's first package payment, excl. GST. Pay creators outside Adsapp."
      icon={<IndianRupee className="size-5" />}
    >
      {list.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : list.isError ? (
        <ErrorState onRetry={() => void list.refetch()} />
      ) : (
        <div className="flex flex-col gap-4">
          {first && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <Total label="Earned" value={rupees(first.earned)} />
              <Total label="Pending" value={rupees(first.pending)} />
              <Total label="Shops paid" value={String(first.shops)} />
            </div>
          )}
          {items.length === 0 ? (
            <EmptyState
              icon={<IndianRupee className="size-6" />}
              title="No shop shares yet"
              body="A share comes when a shop that typed their code pays its first package."
            />
          ) : (
            <ul className="divide-line divide-y">
              {items.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{e.shopName}</p>
                    <p className="text-muted text-xs">
                      Paid {date(e.paidAt)} · {e.percent}% of {rupees(e.baseAmount)}
                      {e.pendingUntil && ` · pending until ${date(e.pendingUntil)}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="font-semibold tabular-nums">{rupees(e.amount)}</span>
                    <Badge tone={TONE[e.status]}>{e.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {list.hasNextPage && (
            <Button
              variant="outline"
              className="self-center"
              loading={list.isFetchingNextPage}
              onClick={() => void list.fetchNextPage()}
            >
              Load more
            </Button>
          )}
        </div>
      )}
    </Sheet>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-subtle rounded-control px-2 py-3">
      <p className="text-muted text-xs font-semibold">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
