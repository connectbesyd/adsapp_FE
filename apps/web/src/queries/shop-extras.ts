'use client';

import { uploadImage } from '@adsapp/api';
import {
  type AddOfflineAppointmentInput,
  type AppointmentSchedule,
  type AppointmentSettings,
  appointmentSettingsSchema,
  type BannerInput,
  type CloseAppointmentSessionInput,
  type CreateAppointmentQueueInput,
  type Media,
  mediaSchema,
  type MyVideo,
  myVideoSchema,
  type OtpSent,
  otpSentSchema,
  type OwnerBanner,
  type OwnerBannerList,
  ownerBannerListSchema,
  ownerBannerSchema,
  type ReelRequestInput,
  type ReopenAppointmentSessionInput,
  type ShopAppointment,
  type ShopAppointmentDay,
  shopAppointmentDaySchema,
  shopAppointmentSchema,
  type ShopReelRequest,
  type ShopReelRequestList,
  shopReelRequestListSchema,
  shopReelRequestSchema,
  type ShopVideoInput,
  type ShopVideoList,
  shopVideoListSchema,
  type ShopVideoUpdateInput,
  type ShopWhatsapp,
  shopWhatsappSchema,
  type UpdateAppointmentQueueInput,
  type UpdateAppointmentSettingsInput,
  type UpdateAppointmentStatusInput,
  type UploadTicket,
  uploadTicketSchema,
  type VerifyWhatsappRechargeInput,
  type WhatsappCheckout,
  whatsappCheckoutSchema,
  type WhatsappHistory,
  whatsappHistorySchema,
  type WhatsappPackList,
  whatsappPackListSchema,
} from '@adsapp/shared';
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useShopCtx } from './shop';

/**
 * Shop dashboard features added after the MVP screens: appointments (S-21 –
 * S-23), WhatsApp order alerts (S-25), area banners (S-05), shop videos
 * (S-20) and reel requests (CR-12). Every rule is the server's.
 */

// ─── Appointments ───────────────────────────────────────────────────

export function useAppointmentSettings() {
  const { client, shop } = useShopCtx();
  return useQuery({
    queryKey: ['appt-settings', shop.id],
    queryFn: () => client.get<AppointmentSettings>('/shop/appointments/settings', { schema: appointmentSettingsSchema }),
  });
}

/** The token board for a day; polled every 30 s while the page is open (new bookings). */
export function useAppointmentDay(date: string | null) {
  const { client, shop } = useShopCtx();
  return useQuery({
    queryKey: ['appt-day', shop.id, date],
    queryFn: () => client.get<ShopAppointmentDay>('/shop/appointments', { query: { date: date ?? undefined }, schema: shopAppointmentDaySchema }),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });
}

export function useAppointmentActions() {
  const { client, shop } = useShopCtx();
  const qc = useQueryClient();
  const settings = (s: AppointmentSettings) => qc.setQueryData(['appt-settings', shop.id], s);
  const day = () => void qc.invalidateQueries({ queryKey: ['appt-day', shop.id] });
  return {
    saveSettings: async (v: UpdateAppointmentSettingsInput) => {
      settings(await client.put<AppointmentSettings>('/shop/appointments/settings', v, { schema: appointmentSettingsSchema }));
    },
    /** A queue's (doctor, chair, bay) weekly sessions. */
    saveSchedule: async (queueId: string, schedule: AppointmentSchedule) => {
      settings(await client.put<AppointmentSettings>(`/shop/appointments/queues/${queueId}/schedule`, { schedule }, { schema: appointmentSettingsSchema }));
      day();
    },
    /** Owner: add a doctor, chair or bay (PLAN_LIMIT_REACHED past the package's queueLimit). */
    createQueue: async (v: CreateAppointmentQueueInput) => {
      const s = await client.post<AppointmentSettings>('/shop/appointments/queues', v, { schema: appointmentSettingsSchema });
      settings(s);
      day();
      return s;
    },
    /** Owner: rename, reorder, switch on/off, pick the staff who handle it. */
    updateQueue: async (queueId: string, v: UpdateAppointmentQueueInput) => {
      settings(await client.patch<AppointmentSettings>(`/shop/appointments/queues/${queueId}`, v, { schema: appointmentSettingsSchema }));
      day();
    },
    /** Owner: QUEUE_HAS_BOOKINGS while it has upcoming tokens. */
    deleteQueue: async (queueId: string) => {
      settings(await client.delete<AppointmentSettings>(`/shop/appointments/queues/${queueId}`, { schema: appointmentSettingsSchema }));
      day();
    },
    setStatus: async (id: string, v: UpdateAppointmentStatusInput) => {
      const a = await client.post<ShopAppointment>(`/shop/appointments/${id}/status`, v, { schema: shopAppointmentSchema });
      // Awaited: the token's buttons stay busy until the board has its new state, so a
      // second tap can't send a move the server would refuse (APPOINTMENT_STATE_INVALID).
      await qc.invalidateQueries({ queryKey: ['appt-day', shop.id] });
      return a;
    },
    addWalkIn: async (v: AddOfflineAppointmentInput) => {
      const a = await client.post<ShopAppointment>('/shop/appointments', v, { schema: shopAppointmentSchema });
      day();
      return a;
    },
    close: async (v: CloseAppointmentSessionInput) => {
      const d = await client.post<ShopAppointmentDay>('/shop/appointments/close', v, { schema: shopAppointmentDaySchema });
      qc.setQueryData(['appt-day', shop.id, v.date], d);
      day();
    },
    reopen: async (v: ReopenAppointmentSessionInput) => {
      const d = await client.post<ShopAppointmentDay>('/shop/appointments/reopen', v, { schema: shopAppointmentDaySchema });
      qc.setQueryData(['appt-day', shop.id, v.date], d);
      day();
    },
  };
}

// ─── WhatsApp order alerts ──────────────────────────────────────────

export function useShopWhatsapp() {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['wa', shop.id], queryFn: () => client.get<ShopWhatsapp>('/shop/whatsapp', { schema: shopWhatsappSchema }) });
}

export function useWhatsappPacks() {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['wa-packs', shop.id], queryFn: () => client.get<WhatsappPackList>('/shop/whatsapp/packs', { schema: whatsappPackListSchema }) });
}

export function useWhatsappHistory() {
  const { client, shop } = useShopCtx();
  return useInfiniteQuery({
    queryKey: ['wa-history', shop.id],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => client.get<WhatsappHistory>('/shop/whatsapp/history', { query: { cursor: pageParam }, schema: whatsappHistorySchema }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useWhatsappActions() {
  const { client, shop } = useShopCtx();
  const qc = useQueryClient();
  const set = (w: ShopWhatsapp) => {
    qc.setQueryData(['wa', shop.id], w);
    void qc.invalidateQueries({ queryKey: ['wa-history', shop.id] });
  };
  return {
    setEnabled: async (enabled: boolean) => set(await client.put<ShopWhatsapp>('/shop/whatsapp', { enabled }, { schema: shopWhatsappSchema })),
    sendCode: (phone: string) => client.post<OtpSent>('/shop/whatsapp/number', { phone }, { schema: otpSentSchema }),
    verify: async (phone: string, code: string) => set(await client.post<ShopWhatsapp>('/shop/whatsapp/number/verify', { phone, code }, { schema: shopWhatsappSchema })),
    recharge: (pack: string) => client.post<WhatsappCheckout>('/shop/whatsapp/recharge', { pack }, { schema: whatsappCheckoutSchema }),
    verifyRecharge: async (v: VerifyWhatsappRechargeInput) => {
      set(await client.post<ShopWhatsapp>('/shop/whatsapp/recharge/verify', v, { schema: shopWhatsappSchema }));
      void qc.invalidateQueries({ queryKey: ['billing'] });
    },
  };
}

// ─── Area banners ───────────────────────────────────────────────────

export function useShopBanners() {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['shop-banners', shop.id], queryFn: () => client.get<OwnerBannerList>('/shop/banners', { schema: ownerBannerListSchema }) });
}

export function useBannerActions() {
  const { client, shop } = useShopCtx();
  const qc = useQueryClient();
  const done = () => void qc.invalidateQueries({ queryKey: ['shop-banners', shop.id] });
  return {
    upload: async (file: File, onProgress: (f: number) => void) => {
      const t = await client.post<UploadTicket>('/shop/uploads', { kind: 'area_banner', contentType: file.type, size: file.size }, { schema: uploadTicketSchema });
      return uploadImage(t, file, (key) => client.post<Media>('/shop/uploads/confirm', { key }, { schema: mediaSchema }), onProgress);
    },
    create: async (v: BannerInput) => {
      const b = await client.post<OwnerBanner>('/shop/banners', v, { schema: ownerBannerSchema });
      done();
      return b;
    },
    update: async (id: string, v: BannerInput) => {
      const b = await client.put<OwnerBanner>(`/shop/banners/${id}`, v, { schema: ownerBannerSchema });
      done();
      return b;
    },
    end: async (id: string) => {
      await client.post<OwnerBanner>(`/shop/banners/${id}/end`, {}, { schema: ownerBannerSchema });
      done();
    },
  };
}

// ─── Shop videos (S-20) ─────────────────────────────────────────────

export function useOwnShopVideos() {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['own-shop-videos', shop.id], queryFn: () => client.get<ShopVideoList>('/shop/videos', { schema: shopVideoListSchema }) });
}

export function useShopVideoActions() {
  const { client, shop } = useShopCtx();
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: ['own-shop-videos', shop.id] });
    void qc.invalidateQueries({ queryKey: ['shop-videos', shop.slug] });
  };
  return {
    preview: (url: string) => client.post('/videos/preview', { url }),
    add: async (v: ShopVideoInput) => {
      const r = await client.post<MyVideo>('/shop/videos', v, { schema: myVideoSchema });
      done();
      return r;
    },
    update: async (id: string, v: ShopVideoUpdateInput) => {
      const r = await client.patch<MyVideo>(`/shop/videos/${id}`, v, { schema: myVideoSchema });
      done();
      return r;
    },
    remove: async (id: string) => {
      await client.delete(`/shop/videos/${id}`);
      done();
    },
  };
}

// ─── Reel requests (CR-12) ──────────────────────────────────────────

export function useShopReelRequests() {
  const { client, shop } = useShopCtx();
  return useQuery({ queryKey: ['reel-requests', shop.id], queryFn: () => client.get<ShopReelRequestList>('/shop/reel-requests', { schema: shopReelRequestListSchema }), retry: false });
}

export function useReelRequestActions() {
  const { client, shop } = useShopCtx();
  const qc = useQueryClient();
  const done = () => void qc.invalidateQueries({ queryKey: ['reel-requests', shop.id] });
  return {
    upload: async (file: File, onProgress: (f: number) => void) => {
      const t = await client.post<UploadTicket>('/shop/reel-requests/uploads', { contentType: file.type, size: file.size }, { schema: uploadTicketSchema });
      return uploadImage(t, file, (key) => client.post<Media>('/shop/reel-requests/uploads/confirm', { key }, { schema: mediaSchema }), onProgress);
    },
    create: async (v: ReelRequestInput) => {
      const r = await client.post<ShopReelRequest>('/shop/reel-requests', v, { schema: shopReelRequestSchema });
      done();
      return r;
    },
    update: async (id: string, v: ReelRequestInput) => {
      const r = await client.put<ShopReelRequest>(`/shop/reel-requests/${id}`, v, { schema: shopReelRequestSchema });
      done();
      return r;
    },
    close: async (id: string) => {
      await client.post(`/shop/reel-requests/${id}/close`, {});
      done();
    },
    remove: async (id: string) => {
      await client.delete(`/shop/reel-requests/${id}`);
      done();
    },
  };
}
