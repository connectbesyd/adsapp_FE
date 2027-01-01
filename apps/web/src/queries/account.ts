'use client';

import {
  type CheckOrderCouponInput,
  type ClaimStatus,
  type CreateReportInput,
  type CreateTicketInput,
  type CustomerOrder,
  type CustomerOrderPage,
  type FollowingList,
  type SavedOfferPage,
  type SavedShopPage,
  type NotificationPage,
  type OrderCoupon,
  type OtpSent,
  type PlaceOrderInput,
  type Profile,
  type ReportReceipt,
  type SavedLocation,
  type SavedLocationInput,
  type SavedLocationList,
  type Ticket,
  type TicketList,
  type UnreadCount,
  type UploadTicket,
  type Wallet,
  type Media,
} from '@adsapp/shared';
import { uploadImage } from '@adsapp/api';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { staffApi, userApi } from '@/lib/api';
import { useStaffSession, useUserSession } from '@/lib/session';

/** Logged-in customer data. Every hook waits for the session. */
function useAuthed() {
  const s = useUserSession();
  return { enabled: s.status === 'authenticated', uid: s.user?.id ?? null };
}

export function useWallet(status: ClaimStatus) {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['wallet', uid, status],
    enabled,
    queryFn: () =>
      userApi.get<Wallet>('/me/coupons', { query: { status }, schema: 'walletSchema' }),
  });
}

export function useProfile() {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['profile', uid],
    enabled,
    queryFn: () => userApi.get<Profile>('/me/profile', { schema: 'profileSchema' }),
  });
}

export function useSaveProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: { name?: string; notifyOffers?: boolean }) =>
      userApi.patch<Profile>('/me/profile', patch, { schema: 'profileSchema' }),
    onSuccess: (p) => {
      qc.setQueryData(['profile', p.id], p);
      userApi.session.updateUser({ name: p.name });
    },
  });
}

/** Add or change a phone or email: code to the new one (PHONE_IN_USE / EMAIL_IN_USE from the server). */
export async function sendContactCode(
  channel: 'whatsapp' | 'email',
  target: string,
): Promise<number> {
  const body = channel === 'whatsapp' ? { channel, phone: target } : { channel, email: target };
  return (await userApi.post<OtpSent>('/me/contact/otp', body, { schema: 'otpSentSchema' }))
    .resendIn;
}

export async function verifyContact(
  channel: 'whatsapp' | 'email',
  target: string,
  code: string,
): Promise<Profile> {
  const body =
    channel === 'whatsapp' ? { channel, phone: target, code } : { channel, email: target, code };
  const p = await userApi.post<Profile>('/me/contact/verify', body, { schema: 'profileSchema' });
  userApi.session.updateUser({ phone: p.phone, email: p.email });
  return p;
}

export function useLocations() {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['locations', uid],
    enabled,
    queryFn: () =>
      userApi.get<SavedLocationList>('/me/locations', { schema: 'savedLocationListSchema' }),
  });
}

export function useSaveLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ v, id }: { v: SavedLocationInput; id: string | null }) =>
      id
        ? userApi.put<SavedLocation>(`/me/locations/${id}`, v, { schema: 'savedLocationSchema' })
        : userApi.post<SavedLocation>('/me/locations', v, { schema: 'savedLocationSchema' }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['locations'] }),
  });
}

export function useDeleteLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => userApi.delete(`/me/locations/${id}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ['locations'] }),
  });
}

export function useFollowing() {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['following', uid],
    enabled,
    queryFn: () => userApi.get<FollowingList>('/me/following', { schema: 'followingListSchema' }),
  });
}

/** Saved offers (U-39), newest save first, 20 a page. */
export function useSavedOffers() {
  const { enabled, uid } = useAuthed();
  return useInfiniteQuery({
    queryKey: ['saved', 'offers', uid],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      userApi.get<SavedOfferPage>('/me/saved/offers', {
        query: { page: pageParam },
        schema: 'savedOfferPageSchema',
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}

/** Saved shops (U-39), newest save first, 20 a page. */
export function useSavedShops() {
  const { enabled, uid } = useAuthed();
  return useInfiniteQuery({
    queryKey: ['saved', 'shops', uid],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      userApi.get<SavedShopPage>('/me/saved/shops', {
        query: { page: pageParam },
        schema: 'savedShopPageSchema',
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}

export function useMyOrders(status: 'all' | 'active' | 'past') {
  const { enabled, uid } = useAuthed();
  return useInfiniteQuery({
    queryKey: ['my-orders', uid, status],
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      userApi.get<CustomerOrderPage>('/me/orders', {
        query: { status, cursor: pageParam },
        schema: 'customerOrderPageSchema',
      }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useMyOrder(id: string) {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['my-order', uid, id],
    enabled,
    queryFn: () =>
      userApi.get<CustomerOrder>(`/me/orders/${id}`, { schema: 'customerOrderSchema' }),
    // The shop moves the order along; keep the timeline fresh while it's open.
    refetchInterval: (q) =>
      q.state.data && ['delivered', 'rejected', 'cancelled'].includes(q.state.data.status)
        ? false
        : 20_000,
  });
}

export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PlaceOrderInput) =>
      userApi.post<CustomerOrder>('/orders', body, { schema: 'customerOrderSchema' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['my-orders'] });
      // A coupon used on the order is no longer active.
      void qc.invalidateQueries({ queryKey: ['wallet'] });
    },
  });
}

/** Checks a coupon code for the cart; only placing the order uses it up. */
export function useCheckOrderCoupon() {
  return useMutation({
    mutationFn: (body: CheckOrderCouponInput) =>
      userApi.post<OrderCoupon>('/orders/coupon', body, { schema: 'orderCouponSchema' }),
  });
}

export function useCancelOrder(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) =>
      userApi.post<CustomerOrder>(
        `/me/orders/${id}/cancel`,
        { reason: reason || null },
        { schema: 'customerOrderSchema' },
      ),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['my-order'] });
      void qc.invalidateQueries({ queryKey: ['my-orders'] });
      // Its coupon goes back to the wallet.
      void qc.invalidateQueries({ queryKey: ['wallet'] });
    },
  });
}

/** Whose bell: the customer or owner login, or (`staff`) the shop dashboard's staff login. */
function useBellLogin(staff: boolean) {
  const user = useUserSession();
  const staffUser = useStaffSession();
  const s = staff ? staffUser : user;
  return {
    client: staff ? staffApi : userApi,
    enabled: s.status === 'authenticated',
    uid: s.user?.id ?? null,
  };
}

/** The bell badge (U-13). Polls until browser push (FCM) is configured (PRD §10). */
export function useUnreadCount(staff = false) {
  const { client, enabled, uid } = useBellLogin(staff);
  return useQuery({
    queryKey: ['unread', uid],
    enabled,
    queryFn: () =>
      client.get<UnreadCount>('/notifications/unread-count', { schema: 'unreadCountSchema' }),
    refetchInterval: 60_000,
  });
}

/**
 * The bell's list. `limit` asks for a shorter page (the header drop-down shows the latest few);
 * `active: false` waits (the drop-down loads only while it's open).
 */
export function useNotifications(
  unreadOnly: boolean,
  opts: { limit?: number; active?: boolean; staff?: boolean } = {},
) {
  const { limit, active = true, staff = false } = opts;
  const { client, enabled, uid } = useBellLogin(staff);
  return useInfiniteQuery({
    queryKey: ['notifications', uid, unreadOnly, limit ?? 'page'],
    enabled: enabled && active,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      client.get<NotificationPage>('/notifications', {
        query: { unreadOnly, cursor: pageParam, limit },
        schema: 'notificationPageSchema',
      }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useMarkRead(staff = false) {
  const qc = useQueryClient();
  const { client } = useBellLogin(staff);
  return useMutation({
    mutationFn: (body: { ids: string[] } | { all: true }) =>
      client.post('/notifications/read', body),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      void qc.invalidateQueries({ queryKey: ['unread'] });
    },
  });
}

export function useTickets() {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['tickets', uid],
    enabled,
    queryFn: () => userApi.get<TicketList>('/tickets', { schema: 'ticketListSchema' }),
  });
}

export function useTicket(id: string) {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['ticket', uid, id],
    enabled,
    queryFn: () => userApi.get<Ticket>(`/tickets/${id}`, { schema: 'ticketSchema' }),
  });
}

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: CreateTicketInput) =>
      userApi.post<Ticket>('/tickets', v, { schema: 'ticketSchema' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tickets'] }),
  });
}

export function useReplyTicket(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      userApi.post<Ticket>(`/tickets/${id}/messages`, { body }, { schema: 'ticketSchema' }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['ticket'] }),
  });
}

/** Report a shop or offer (U-20a). */
export async function sendReport(v: CreateReportInput): Promise<string> {
  return (await userApi.post<ReportReceipt>('/reports', v, { schema: 'reportReceiptSchema' }))
    .message;
}

/** Report photo: pre-signed upload and confirm, then the key goes with the report. */
export async function uploadReportPhoto(
  file: File,
  onProgress: (f: number) => void,
): Promise<string> {
  const ticket = await userApi.post<UploadTicket>(
    '/reports/uploads',
    { contentType: file.type, size: file.size },
    { schema: 'uploadTicketSchema' },
  );
  return uploadImage(
    ticket,
    file,
    (key) => userApi.post<Media>('/reports/uploads/confirm', { key }, { schema: 'mediaSchema' }),
    onProgress,
  );
}
