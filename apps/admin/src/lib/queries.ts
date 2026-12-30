'use client';

import {
  type ActivityLogPage,
  activityLogPageSchema,
  type AdminAccountList,
  adminAccountListSchema,
  type AdminActionResult,
  type AdminCategory,
  adminCategorySchema,
  type AdminOverview,
  adminOverviewSchema,
  type AdminPaymentPage,
  adminPaymentPageSchema,
  type AdminPlaceList,
  adminPlaceListSchema,
  type AdminPlanList,
  adminPlanListSchema,
  type AdminShopDetail,
  adminShopDetailSchema,
  type AdminShopPage,
  adminShopPageSchema,
  type AdminShopPostPage,
  adminShopPostPageSchema,
  type AdminSubscriptionPage,
  adminSubscriptionPageSchema,
  type AdminTicket,
  type AdminTicketPage,
  adminTicketPageSchema,
  adminTicketSchema,
  type AdminTrends,
  adminTrendsSchema,
  type AdminUserDetail,
  adminUserDetailSchema,
  type AdminUserPage,
  adminUserPageSchema,
  type Approval,
  type ApprovalList,
  approvalListSchema,
  approvalSchema,
  type InsightRange,
  type LookupResult,
  lookupResultSchema,
  type ModerationQueue,
  moderationQueueSchema,
  type NewShops,
  newShopsSchema,
  type RevenueReport,
  revenueReportSchema,
  type ShopClosePreview,
  type ShopPostView,
  shopClosePreviewSchema,
  type TicketAssigneeList,
  ticketAssigneeListSchema,
} from '@adsapp/shared';
import { type Query } from '@adsapp/api';
import { keepPreviousData, queryOptions, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminApi } from './api';
import { keepWithin } from './list-search';
import { listOf } from './schemas';
import { useAdminSession } from './session';
import { POLL_IDLE_MS, useIdle } from './use-idle';

/** Admin data waits for the admin session; every route is role-checked by the API. */
function useOn() {
  const s = useAdminSession();
  return s.status === 'authenticated';
}

const clean = (q: Record<string, unknown>): Query => Object.fromEntries(Object.entries(q).filter(([, v]) => v !== '' && v !== undefined && v !== null)) as Query;

// All three poll only while someone is using the panel (useIdle): a poll refreshes
// the session, so polling forever defeated the API's 1-hour idle logout.
export function useOverview() {
  const on = useOn();
  const idle = useIdle(POLL_IDLE_MS);
  return useQuery({ queryKey: ['overview'], enabled: on, queryFn: () => adminApi.get<AdminOverview>('/admin/overview', { schema: adminOverviewSchema }), refetchInterval: idle ? false : 60_000 });
}

/** The overview graphs; heavier than the tiles, so they refresh every 5 minutes. */
export function useTrends(range: InsightRange) {
  const on = useOn();
  const idle = useIdle(POLL_IDLE_MS);
  return useQuery({ queryKey: ['overview-trends', range], enabled: on, queryFn: () => adminApi.get<AdminTrends>('/admin/overview/trends', { query: { range }, schema: adminTrendsSchema }), placeholderData: keepPreviousData, staleTime: 300_000, refetchInterval: idle ? false : 300_000 });
}

/** One of the two new-shop lists (A-04), 50 a page; polls while someone is using the panel. */
export function useNewShops(list: 'waiting' | 'recent') {
  const on = useOn();
  const idle = useIdle(POLL_IDLE_MS);
  return useInfiniteQuery({
    queryKey: ['new-shops', list],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<NewShops>('/admin/shops/new', { query: clean({ list, cursor: pageParam }), schema: newShopsSchema }),
    getNextPageParam: (l) => (list === 'waiting' ? l.waitingNextCursor : l.recentNextCursor) ?? undefined,
    refetchInterval: idle ? false : 60_000,
  });
}

/** What the place boxes suggest for a text; '' = the districts with the most shops. */
export const placesQuery = (q: string, only?: 'district') =>
  queryOptions({
    queryKey: ['places', q, only ?? ''],
    queryFn: () => adminApi.get<AdminPlaceList>('/admin/places', { query: clean({ q, only }), schema: adminPlaceListSchema }),
    staleTime: 60_000,
  });

export function usePlaces(q: string, only: 'district' | undefined, enabled: boolean) {
  const on = useOn();
  return useQuery({ ...placesQuery(q, only), enabled: on && enabled, placeholderData: keepPreviousData });
}

export function useShops(q: Record<string, string>, enabled = true) {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['shops', q],
    enabled: on && enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<AdminShopPage>('/admin/shops', { query: clean({ ...q, cursor: pageParam }), schema: adminShopPageSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

export function useShop(id: string) {
  const on = useOn();
  return useQuery({ queryKey: ['shop', id], enabled: on, queryFn: () => adminApi.get<AdminShopDetail>(`/admin/shops/${id}`, { schema: adminShopDetailSchema }) });
}

/** A shop's posts of one kind (or the reported ones of every kind), 20 a page, reported ones first. */
export function useShopPosts(id: string, type: ShopPostView) {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['shop-posts', id, type],
    enabled: on,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => adminApi.get<AdminShopPostPage>(`/admin/shops/${id}/posts`, { query: { type, page: pageParam }, schema: adminShopPostPageSchema }),
    getNextPageParam: (l) => (l.hasMore ? l.page + 1 : undefined),
    // Keeps the tabs' numbers while another kind loads.
    placeholderData: keepPreviousData,
  });
}

/** What closing the shop now would do, and what stands in the way; read fresh each time the sheet opens. */
export function useShopClosePreview(id: string, enabled: boolean) {
  const on = useOn();
  return useQuery({ queryKey: ['shop-close', id], enabled: on && enabled, queryFn: () => adminApi.get<ShopClosePreview>(`/admin/shops/${id}/close`, { schema: shopClosePreviewSchema }), staleTime: 0, gcTime: 0 });
}

export function useModeration(view: 'open' | 'handled') {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['moderation', view],
    enabled: on,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => adminApi.get<ModerationQueue>('/admin/moderation', { query: { view, page: pageParam }, schema: moderationQueueSchema }),
    getNextPageParam: (l) => l.nextPage ?? undefined,
  });
}

export function useUsers(q: Record<string, string>) {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['users', q],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<AdminUserPage>('/admin/users', { query: clean({ ...q, cursor: pageParam }), schema: adminUserPageSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

export function useUser(id: string) {
  const on = useOn();
  return useQuery({ queryKey: ['user', id], enabled: on, queryFn: () => adminApi.get<AdminUserDetail>(`/admin/users/${id}`, { schema: adminUserDetailSchema }) });
}

export function useLookup(q: string) {
  const on = useOn();
  return useQuery({ queryKey: ['lookup', q], enabled: on && q.length > 0, queryFn: () => adminApi.get<LookupResult>('/admin/lookup', { query: { q }, schema: lookupResultSchema }) });
}

/** 50 a page (cursor), newest first; the filters stay on every page. */
export function useTickets(q: Record<string, string>) {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['tickets', q],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<AdminTicketPage>('/admin/tickets', { query: clean({ ...q, cursor: pageParam }), schema: adminTicketPageSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

export function useTicket(id: string) {
  const on = useOn();
  return useQuery({ queryKey: ['ticket', id], enabled: on, queryFn: () => adminApi.get<AdminTicket>(`/admin/tickets/${id}`, { schema: adminTicketSchema }) });
}

/** Everyone a ticket can be given to, for every role (support can't open the accounts page). */
export function useTicketAssignees() {
  const on = useOn();
  return useQuery({ queryKey: ['ticket-assignees'], enabled: on, queryFn: () => adminApi.get<TicketAssigneeList>('/admin/tickets/assignees', { schema: ticketAssigneeListSchema }), select: (d) => d.people, staleTime: 300_000 });
}

export function useSubscriptions(view: string, q: string) {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['subscriptions', view, q],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<AdminSubscriptionPage>('/admin/subscriptions', { query: clean({ view, q, cursor: pageParam }), schema: adminSubscriptionPageSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    placeholderData: keepWithin(view),
  });
}

export function usePayments(status: string, q: string) {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['payments', status, q],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<AdminPaymentPage>('/admin/payments', { query: clean({ status, q, cursor: pageParam }), schema: adminPaymentPageSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    placeholderData: keepWithin(status),
  });
}

/** Not for support (28 Dec 2026): the API refuses them. */
/** `shopId` empty = every shop. */
export type RevenueAsk = { groupBy: string; from: string; to: string; shopId: string };

export function useRevenue(q: RevenueAsk) {
  const on = useOn();
  return useQuery({ queryKey: ['revenue', q], enabled: on, queryFn: () => adminApi.get<RevenueReport>('/admin/revenue', { query: clean(q), schema: revenueReportSchema }), placeholderData: keepPreviousData });
}

/** "Ravi's Café" → "ravi-s-café": safe in a file name. */
const fileName = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'shop';

/** CSV export needs the bearer token, so it's fetched and saved as a file. */
export async function downloadRevenueCsv(q: RevenueAsk, shopName?: string) {
  const csv = await adminApi.get<string>('/admin/revenue', { query: clean({ ...q, format: 'csv' }) });
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `adsapp-revenue-${shopName ? `${fileName(shopName)}-` : ''}${q.groupBy}-${q.from}-${q.to}.csv` });
  a.click();
  // Revoking at once can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function useApprovals(status: string, q: string) {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['approvals', status, q],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<ApprovalList>('/admin/approvals', { query: clean({ status, q, cursor: pageParam }), schema: approvalListSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    placeholderData: keepWithin(status),
  });
}

export function useApproval(id: string) {
  const on = useOn();
  return useQuery({ queryKey: ['approval', id], enabled: on, queryFn: () => adminApi.get<Approval>(`/admin/approvals/${id}`, { schema: approvalSchema }) });
}

export function usePlans() {
  const on = useOn();
  return useQuery({ queryKey: ['plans'], enabled: on, queryFn: () => adminApi.get<AdminPlanList>('/admin/plans', { schema: adminPlanListSchema }) });
}

export function useCategories() {
  const on = useOn();
  return useQuery({ queryKey: ['admin-categories'], enabled: on, queryFn: () => adminApi.get<{ categories: AdminCategory[] }>('/admin/categories', { schema: listOf('categories', adminCategorySchema) }), select: (d) => d.categories });
}

export function useAccounts() {
  const on = useOn();
  return useQuery({ queryKey: ['accounts'], enabled: on, queryFn: () => adminApi.get<AdminAccountList>('/admin/accounts', { schema: adminAccountListSchema }) });
}

export function useActivity(q: Record<string, string>) {
  const on = useOn();
  return useInfiniteQuery({
    queryKey: ['activity', q],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminApi.get<ActivityLogPage>('/admin/activity-log', { query: clean({ ...q, cursor: pageParam }), schema: activityLogPageSchema }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

/** Run a mutation, refresh what it touched, and say what happened. */
export function useAct() {
  const qc = useQueryClient();
  return async function act<T>(fn: () => Promise<T>, invalidate: string[], done?: string): Promise<T> {
    const r = await fn();
    await Promise.all(invalidate.map((k) => qc.invalidateQueries({ queryKey: [k] })));
    const res = r as Partial<AdminActionResult> | undefined;
    if (res && res.status === 'requested') toast.info('Sent for approval');
    else if (done) toast.success(done);
    return r;
  };
}

