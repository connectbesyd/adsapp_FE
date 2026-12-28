'use client';

import { type AppNotification, type NotificationPage, notificationPageSchema } from '@adsapp/shared';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from './api';
import { useAdminSession } from './session';
import { POLL_IDLE_MS, useIdle } from './use-idle';

/** My own alerts, for the bell: a request to decide, a ticket given to me, a post many people report. */
export interface TeamAlerts {
  state: 'loading' | 'error' | 'ready';
  items: AppNotification[];
  unread: number;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  onRead: (alert: AppNotification) => void;
  onReadAll: () => void;
}

/** Newest first, 15 a page. Read again every minute while someone uses the panel (`useIdle`). */
export function useTeamAlerts(): TeamAlerts {
  const on = useAdminSession().status === 'authenticated';
  const idle = useIdle(POLL_IDLE_MS);
  const qc = useQueryClient();
  const q = useInfiniteQuery({
    queryKey: ['team-alerts'],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      adminApi.get<NotificationPage>('/admin/notifications', {
        query: { limit: 15, ...(pageParam && { cursor: pageParam }) },
        schema: notificationPageSchema,
      }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    refetchInterval: idle ? false : 60_000,
  });
  const read = useMutation({
    mutationFn: (body: { ids: string[] } | { all: true }) => adminApi.post('/admin/notifications/read', body),
    onSettled: () => qc.invalidateQueries({ queryKey: ['team-alerts'] }),
  });
  return {
    state: q.data ? 'ready' : q.isError ? 'error' : 'loading',
    items: q.data?.pages.flatMap((p) => p.notifications) ?? [],
    unread: q.data?.pages[0]?.unreadCount ?? 0,
    hasMore: !!q.hasNextPage,
    loadingMore: q.isFetchingNextPage,
    onLoadMore: () => void q.fetchNextPage(),
    onRetry: () => void q.refetch(),
    onRead: (n) => {
      if (!n.read) read.mutate({ ids: [n.id] });
    },
    onReadAll: () => read.mutate({ all: true }),
  };
}

const ID = '[0-9a-fA-F-]{36}';
/** The panel's pages an alert may open. The first part that matches decides. */
const PAGES: [RegExp, (path: string) => string][] = [
  [new RegExp(`^/(approvals|tickets|shops|users)/${ID}$`), (p) => p],
  [/^\/(approvals|tickets|moderation|moderation\/events|moderation\/videos|creators|banners|payouts)$/, (p) => p],
  // Codes are looked after on the creators page; there is no page for one code.
  [/^\/creators\//, () => '/creators'],
];

/**
 * Where an alert goes, or null when the panel has no such page: an admin who is also told
 * something as a customer must not land on "page not found".
 */
export function alertHref(link: string | null): string | null {
  const path = link?.split(/[?#]/)[0] ?? '';
  for (const [pattern, to] of PAGES) if (pattern.test(path)) return to(path);
  return null;
}
