'use client';

import { type ApiClient, isApiError, uploadImage } from '@adsapp/api';
import {
  type BillingOverview,
  type CancelReason,
  type Checkout,
  type CouponInput,
  type DeliverySettings,
  type ImportItemsInput,
  type InsightRange,
  type Item,
  type ItemInput,
  type ItemList,
  type ItemQuickUpdate,
  type OfferInput,
  type OfferStatsList,
  type OwnerOffer,
  type OwnerOfferList,
  type OwnerShop,
  type PlanList,
  type RecentRedemptions,
  type RedeemPreview,
  type RedemptionList,
  type ShopDeliveryInput,
  type ShopInsights,
  type ShopOrder,
  type ShopOrderPage,
  type ShopPaymentList,
  type ShopRole,
  type StaffCredentials,
  type StaffList,
  type UploadTicket,
  type VerifyPaymentInput,
  type Media,
} from '@adsapp/shared';
import { type InfiniteData, keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext } from 'react';
import { openHtmlInNewTab } from '@/lib/open-html';

/** The dashboard's session (owner or staff) and shop, set by the (dashboard) layout. */
export interface ShopCtx {
  client: ApiClient;
  role: ShopRole;
  shop: OwnerShop;
}
export const ShopContext = createContext<ShopCtx | null>(null);
export function useShopCtx(): ShopCtx {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShopCtx needs the shop dashboard layout');
  return ctx;
}

// ─── Shop ──────────────────────────────────────────────────────────

export function ownerShopQuery(client: ApiClient, key: string) {
  return {
    queryKey: ['owner-shop', key],
    queryFn: () => client.get<OwnerShop>('/shop', { schema: 'ownerShopSchema' }),
    retry: false,
  } as const;
}

export function useRefreshShop() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['owner-shop'] });
}

/** Shop photos: pre-signed PUT, confirm (checked and resized on the server), then the key is saved on the shop. */
export async function uploadShopMedia(client: ApiClient, kind: 'logo' | 'photo' | 'queue', file: File, onProgress: (f: number) => void) {
  const t = await client.post<UploadTicket>('/shop/uploads', { kind, contentType: file.type, size: file.size }, { schema: 'uploadTicketSchema' });
  return uploadImage(t, file, (key) => client.post<Media>('/shop/uploads/confirm', { key }, { schema: 'mediaSchema' }), onProgress);
}

export async function uploadCatalogMedia(client: ApiClient, kind: 'item' | 'poster', file: File, onProgress: (f: number) => void) {
  const t = await client.post<UploadTicket>('/shop/catalog/uploads', { kind, contentType: file.type, size: file.size }, { schema: 'uploadTicketSchema' });
  return uploadImage(t, file, (key) => client.post<Media>('/shop/catalog/uploads/confirm', { key }, { schema: 'mediaSchema' }), onProgress);
}

// ─── Orders (S-11, S-12) ──────────────────────────────────────────

export interface OrderQuery {
  status: string;
  from?: string;
  to?: string;
}

type OrderPages = InfiniteData<ShopOrderPage, string | undefined>;

/**
 * Puts a freshly polled first page on top of the loaded ones. The poll covers every order down to
 * its last one (ids sort by time), so an order in that span that it doesn't list has moved to
 * another status and goes; older ones stay as they were.
 */
export function mergeHead(old: OrderPages, head: ShopOrderPage): OrderPages {
  const last = head.orders.at(-1);
  if (!head.nextCursor || !last) return { pages: [head], pageParams: [undefined] };
  const pages = old.pages.map((p) => ({ ...p, orders: p.orders.filter((o) => o.id < last.id) }));
  const [first, ...rest] = pages;
  if (!first) return { pages: [head], pageParams: [undefined] };
  return {
    ...old,
    pages: [{ ...first, orders: [...head.orders, ...first.orders], counts: head.counts }, ...rest],
  };
}

export function useShopOrders(q: OrderQuery) {
  const { client, shop } = useShopCtx();
  const qc = useQueryClient();
  const key = ['shop-orders', shop.id, q];
  const page = (cursor?: string) => client.get<ShopOrderPage>('/shop/orders', { query: { status: q.status, from: q.from || undefined, to: q.to || undefined, cursor }, schema: 'shopOrderPageSchema' });
  // New orders arrive by push once FCM is set up; until then the board polls (history doesn't).
  const live = q.status === 'placed' || q.status === 'active' || q.status === 'in_progress';
  const list = useInfiniteQuery({
    queryKey: key,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => page(pageParam),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    // A refetch asks for every loaded page, so with several pages only the first is polled (below).
    refetchInterval: (query) => (live && (query.state.data?.pages.length ?? 0) <= 1 ? 15_000 : false),
    placeholderData: keepPreviousData,
  });
  const many = live && !list.isPlaceholderData && (list.data?.pages.length ?? 0) > 1;
  useQuery({
    queryKey: ['shop-orders-head', shop.id, q],
    enabled: many,
    queryFn: async () => {
      const head = await page();
      qc.setQueryData<OrderPages>(key, (old) => old && mergeHead(old, head));
      return head.counts;
    },
    staleTime: 15_000,
    refetchInterval: 15_000,
  });
  return list;
}

/**
 * The newest open orders with the counts, polled. One request shared by the dashboard's new-order
 * badge and sound (every page) and the list on its home page.
 */
function openOrdersQuery(ctx: ShopCtx | null) {
  return {
    queryKey: ['shop-orders-count', ctx?.shop.id],
    queryFn: () => ctx!.client.get<ShopOrderPage>('/shop/orders', { query: { status: 'active', limit: 10 }, schema: 'shopOrderPageSchema' }),
    refetchInterval: 15_000,
  } as const;
}

/** New-order badge + sound trigger. */
export function useNewOrderCount(enabled: boolean) {
  const ctx = useContext(ShopContext);
  return useQuery({ ...openOrdersQuery(ctx), enabled: enabled && !!ctx, select: (p) => p.counts });
}

/** The 10 newest open orders, for the dashboard's home page. */
export function useOpenOrders(enabled: boolean) {
  return useQuery({ ...openOrdersQuery(useShopCtx()), enabled });
}

export function useShopOrder(id: string) {
  const { client, shop } = useShopCtx();
  return useQuery({
    queryKey: ['shop-order', shop.id, id],
    queryFn: () => client.get<ShopOrder>(`/shop/orders/${id}`, { schema: 'shopOrderSchema' }),
    // Polled while it can still move (the customer may cancel); a finished order stops polling.
    refetchInterval: (query) => (query.state.data && query.state.data.nextStatuses.length === 0 ? false : 20_000),
  });
}

export function useMoveOrder() {
  const { client, shop } = useShopCtx();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: string; reason: string | null }) => client.post<ShopOrder>(`/shop/orders/${id}/status`, { status, reason }, { schema: 'shopOrderSchema' }),
    onSuccess: (order) => qc.setQueryData(['shop-order', shop.id, order.id], order),
    // Returned, so mutateAsync waits for the fresh lists: the buttons stay busy
    // until the new `nextStatuses` arrive and a second tap can't send a stale move.
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['shop-orders'] }),
        qc.invalidateQueries({ queryKey: ['shop-order'] }),
        qc.invalidateQueries({ queryKey: ['shop-orders-count'] }),
      ]),
  });
}

// ─── Redeem (S-13) ────────────────────────────────────────────────

export function useRecentRedemptions(enabled = true) {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['redemptions', shop.id], queryFn: () => client.get<RecentRedemptions>('/shop/redeem/recent', { schema: 'recentRedemptionsSchema' }), enabled });
}

/** Every redemption, one numbered page at a time; the last page stays on screen while the next loads. */
export function useRedemptionHistory({ q, page }: { q?: string; page: number }) {
  const { client, shop } = useShopCtx();
  const text = q?.trim() || undefined;
  return useQuery({
    queryKey: ['redemptions', shop.id, 'history', { q: text, page }],
    queryFn: () => client.get<RedemptionList>('/shop/redeem/history', { query: { q: text, page }, schema: 'redemptionListSchema' }),
    placeholderData: keepPreviousData,
  });
}

export function useRedeem() {
  const { client } = useShopCtx();
  const qc = useQueryClient();
  return {
    preview: (code: string) => client.post<RedeemPreview>('/shop/redeem/preview', { code }, { schema: 'redeemPreviewSchema' }),
    redeem: async (code: string) => {
      await client.post('/shop/redeem', { code });
      void qc.invalidateQueries({ queryKey: ['redemptions'] });
      // The offer list shows "N redeemed" per coupon.
      void qc.invalidateQueries({ queryKey: ['owner-offers'] });
    },
  };
}

// ─── Offers and coupons (S-05, S-08, S-09) ────────────────────────

/**
 * The server sends 50 a page (LIM-15); these hooks keep every loaded page
 * and give one merged list plus `loadMore` for a "Load more" button.
 */
function merged<P, D>(q: { data?: { pages: P[] }; isPending: boolean; isError: boolean; refetch: () => unknown; hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown }, join: (pages: P[]) => D) {
  return {
    data: q.data ? join(q.data.pages) : undefined,
    isPending: q.isPending,
    isError: q.isError,
    refetch: () => void q.refetch(),
    hasMore: q.hasNextPage,
    loadingMore: q.isFetchingNextPage,
    loadMore: () => void q.fetchNextPage(),
  };
}

export function useOwnerOffers() {
  const { client, shop } = useShopCtx();
  const q = useInfiniteQuery({
    queryKey: ['owner-offers', shop.id],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => client.get<OwnerOfferList>('/shop/offers', { query: { page: pageParam }, schema: 'ownerOfferListSchema' }),
    getNextPageParam: (l) => (l.hasMore ? l.page + 1 : undefined),
  });
  return merged(q, (pages) => ({ offers: pages.flatMap((p) => p.offers) }));
}

/**
 * One offer for the edit screen (`GET /shop/offers/:id`). The key sits under
 * 'owner-offers', so every offer action that refreshes the list refreshes it too.
 */
export function useOwnerOffer(id: string) {
  const { client, shop } = useShopCtx();
  return useQuery({
    queryKey: ['owner-offers', shop.id, 'one', id],
    queryFn: () => client.get<OwnerOffer>(`/shop/offers/${encodeURIComponent(id)}`, { schema: 'ownerOfferSchema' }),
  });
}

export function useOfferActions() {
  const { client } = useShopCtx();
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: ['owner-offers'] });
    void qc.invalidateQueries({ queryKey: ['billing'] });
  };
  return {
    save: async (v: OfferInput, id: string | null) => {
      const o = id ? await client.put<OwnerOffer>(`/shop/offers/${id}`, v, { schema: 'ownerOfferSchema' }) : await client.post<OwnerOffer>('/shop/offers', v, { schema: 'ownerOfferSchema' });
      done();
      return o;
    },
    setCoupon: async (id: string, c: CouponInput | null) => {
      const o = c ? await client.put<OwnerOffer>(`/shop/offers/${id}/coupon`, c, { schema: 'ownerOfferSchema' }) : await client.delete<OwnerOffer>(`/shop/offers/${id}/coupon`, { schema: 'ownerOfferSchema' });
      done();
      return o;
    },
    act: async (id: string, action: 'publish' | 'pause' | 'end') => {
      const o = await client.post<OwnerOffer>(`/shop/offers/${id}/${action}`, {}, { schema: 'ownerOfferSchema' });
      done();
      return o;
    },
  };
}

// ─── Items (S-06) ─────────────────────────────────────────────────

/**
 * The owner's items, filtered on the server (`q` = name contains, `category`), so items on later
 * pages are found too. The last list stays on screen while a new search loads (`fetching`).
 */
export function useItems(filter: { q?: string; category?: string } = {}) {
  const { client, shop } = useShopCtx();
  const q = filter.q?.trim() || undefined;
  const category = filter.category || undefined;
  const query = useInfiniteQuery({
    queryKey: ['items', shop.id, { q, category }],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => client.get<ItemList>('/shop/items', { query: { page: pageParam, q, category }, schema: 'itemListSchema' }),
    getNextPageParam: (l) => (l.hasMore ? l.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
  return {
    ...merged(query, (pages) => {
      const last = pages[pages.length - 1]!;
      return { items: pages.flatMap((p) => p.items), total: last.total, limit: last.limit, itemsEnabled: last.itemsEnabled, categories: last.categories };
    }),
    fetching: query.isPlaceholderData,
  };
}

/** The shop's items with a name like `q` (the first page), outside the list on screen. */
export async function searchShopItems(client: ApiClient, q: string): Promise<Item[]> {
  const list = await client.get<ItemList>('/shop/items', { query: { page: 1, q: q || undefined }, schema: 'itemListSchema' });
  return list.items;
}

export function useItemActions() {
  const { client } = useShopCtx();
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ['items'] });
  return {
    save: async (v: ItemInput, id: string | null) => {
      const i = id ? await client.put<Item>(`/shop/items/${id}`, v, { schema: 'itemSchema' }) : await client.post<Item>('/shop/items', v, { schema: 'itemSchema' });
      void done();
      return i;
    },
    /** The list's switches: in stock, hidden (`PATCH /shop/items/:id`). */
    quick: async (id: string, v: ItemQuickUpdate) => {
      const i = await client.patch<Item>(`/shop/items/${id}`, v, { schema: 'itemSchema' });
      void done();
      return i;
    },
    importRows: async (v: ImportItemsInput) => {
      const r = await client.post<{ created: number }>('/shop/items/import', v);
      void done();
      return r.created;
    },
  };
}

// ─── Insights (S-14, S-15) ────────────────────────────────────────

export function useInsights(range: InsightRange) {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['insights', shop.id, range], queryFn: () => client.get<ShopInsights>('/shop/insights', { query: { range }, schema: 'shopInsightsSchema' }), placeholderData: keepPreviousData });
}

export function useOfferStats(range: InsightRange, enabled = true) {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['offer-stats', shop.id, range], enabled, queryFn: () => client.get<OfferStatsList>('/shop/insights/offers', { query: { range }, schema: 'offerStatsListSchema' }), placeholderData: keepPreviousData });
}

// ─── Delivery, billing, staff (owner) ─────────────────────────────

export function useDelivery() {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['delivery', shop.id], queryFn: () => client.get<DeliverySettings>('/shop/delivery', { schema: 'deliverySettingsSchema' }) });
}

export function useSaveDelivery() {
  const { client } = useShopCtx();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: ShopDeliveryInput) => client.put<DeliverySettings>('/shop/delivery', v, { schema: 'deliverySettingsSchema' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['delivery'] });
      void qc.invalidateQueries({ queryKey: ['owner-shop'] });
      void qc.invalidateQueries({ queryKey: ['items'] });
    },
  });
}

export function useBilling(enabled = true) {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['billing', shop.id], enabled, queryFn: () => client.get<BillingOverview>('/shop/billing', { schema: 'billingOverviewSchema' }) });
}

export function usePlans() {
  const { client } = useShopCtx();
  return useQuery({ queryKey: ['plans'], queryFn: () => client.get<PlanList>('/plans', { auth: false, schema: 'planListSchema' }), staleTime: 5 * 60_000 });
}

export function usePayments() {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['payments', shop.id], queryFn: () => client.get<ShopPaymentList>('/shop/billing/payments', { schema: 'shopPaymentListSchema' }) });
}

export function useBillingActions() {
  const { client } = useShopCtx();
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: ['billing'] });
    void qc.invalidateQueries({ queryKey: ['payments'] });
    void qc.invalidateQueries({ queryKey: ['owner-shop'] });
    void qc.invalidateQueries({ queryKey: ['delivery'] });
  };
  return {
    /** One package per shop; the server decides upgrade (now) or downgrade (at the month end). */
    checkout: (packageCode: string, queuePacks = 0) =>
      client
        .post<Checkout>('/shop/billing/subscribe', { package: packageCode, queuePacks }, { schema: 'checkoutSchema' })
        .catch((e: unknown) => {
          // An earlier payment went through after all: the package is on now, so show that.
          if (isApiError(e, 'CHECKOUT_ALREADY_PAID')) done();
          throw e;
        }),
    /** The server checks the signature and reads the subscription back from Razorpay. */
    verify: async (v: VerifyPaymentInput) => {
      const billing = await client.post<BillingOverview>('/shop/billing/verify', v, { schema: 'billingOverviewSchema' });
      done();
      return billing;
    },
    /** Stops the renewal; the package runs to the end of the paid month. */
    cancelPlan: async (reason?: CancelReason) => {
      await client.post('/shop/billing/cancel', reason ? { reason } : {});
      done();
    },
    /** GST invoice (HTML, needs the token): opened as a script-free blob in a new tab. */
    openInvoice: (paymentId: string) =>
      openHtmlInNewTab(() => client.get<string>(`/shop/billing/payments/${encodeURIComponent(paymentId)}/invoice`)),
  };
}

/** The shop's staff logins (owner only: pass `enabled: false` for staff, who can't read them). */
export function useStaff({ enabled = true }: { enabled?: boolean } = {}) {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['staff', shop.id], queryFn: () => client.get<StaffList>('/shop/staff', { schema: 'staffListSchema' }), enabled });
}

export function useStaffActions() {
  const { client } = useShopCtx();
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: ['staff'] });
    void qc.invalidateQueries({ queryKey: ['billing'] });
  };
  return {
    add: async (v: { name: string; username?: string }) => {
      const c = await client.post<StaffCredentials>('/shop/staff', v, { schema: 'staffCredentialsSchema' });
      done();
      return c;
    },
    reset: async (id: string) => {
      const c = await client.post<StaffCredentials>(`/shop/staff/${id}/reset-password`, {}, { schema: 'staffCredentialsSchema' });
      done();
      return c;
    },
    remove: async (id: string) => {
      await client.delete(`/shop/staff/${id}`);
      done();
    },
  };
}
