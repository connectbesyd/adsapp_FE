'use client';

import { type AdminPayout, type AdminPayoutPage, adminPayoutPageSchema, type CreatorsDue, creatorsDueSchema, type RecordPayoutInput } from '@adsapp/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { adminApi } from './api';
import { useAct } from './queries';
import { useAdminRole } from './session';

/** Everything that shows what a creator was paid or is still due. */
const TOUCHED = ['creators-due', 'creator-payouts', 'creators', 'creator-earnings'];

/** Managers and above; the API refuses support. */
function useOn() {
  const role = useAdminRole();
  return role !== null && role !== 'support';
}

/** Creators with money due, the most first, 50 a page. */
export function useCreatorsDue() {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['creators-due'],
    enabled: on,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => adminApi.get<CreatorsDue>('/admin/creator-payouts/due', { query: { page: pageParam }, schema: creatorsDueSchema }),
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
  });
}

/** Transfers written down, newest first. */
export function useCreatorPayouts() {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['creator-payouts'],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<AdminPayoutPage>('/admin/creator-payouts', { query: pageParam ? { cursor: pageParam } : {}, schema: adminPayoutPageSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });
}

/** Super admin only: write a transfer down, or cancel an entry made by mistake. */
export function usePayoutActions() {
  const act = useAct();
  return {
    record: (input: RecordPayoutInput) => act(() => adminApi.post<AdminPayout>('/admin/creator-payouts', input), TOUCHED, 'Payment written down'),
    cancel: (id: string, reason: string) => act(() => adminApi.post<AdminPayout>(`/admin/creator-payouts/${id}/cancel`, { reason }), TOUCHED, 'Entry cancelled'),
  };
}
