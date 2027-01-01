'use client';

import { isApiError, uploadFile, uploadImage } from '@adsapp/api';
import {
  type AppointmentAvailability,
  type BookAppointmentInput,
  type CodeLanding,
  type CoinsPage,
  type CreatorApplicationInput,
  type CreatorCodeResult,
  type CreatorDashboard,
  type CreatorReelRequestPage,
  type CustomerAppointment,
  type CustomerAppointmentPage,
  type EventCheckout,
  type EventFeedPage,
  type EventInput,
  type EventInsights,
  type EventPage,
  type EventPricing,
  type Media,
  type MyCreator,
  type MyCreatorCode,
  type MyEvent,
  type MyEventList,
  type MyVideo,
  type MyVideoList,
  type PlaceList,
  type PlaceName,
  PLACES,
  placeLabel,
  type PublicCreator,
  type UpdateCreatorProfileInput,
  type UploadTicket,
  type VerifyEventPaymentInput,
  type VideoCard,
  type VideoFeedPage,
  type VideoInput,
  type VideoList,
  type VideoPreview,
  type VideoUpdateInput,
} from '@adsapp/shared';
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { userApi } from '@/lib/api';
import { type BrowseLocation, type Radius } from '@/lib/location';
import { openHtmlInNewTab } from '@/lib/open-html';
import { useUserSession } from '@/lib/session';
import { sessionKey } from './browse';

/**
 * Places, events, videos, coins, creators and appointments for customers
 * (U-24 – U-38, CR-01 – CR-14). Lists are paged by the server.
 */

function useAuthed() {
  const s = useUserSession();
  return { enabled: s.status === 'authenticated', uid: s.user?.id ?? null, customer: s.user?.role === 'user' };
}

// ─── Places (U-38) ──────────────────────────────────────────────────

/** Places with live shops near a point, or found by name / pincode. */
export function usePlaces(near: { lat: number; lng: number } | null, q: string) {
  const query = q.trim();
  const search = query.length >= 2;
  return useQuery({
    queryKey: ['places', search ? query : null, search ? null : near?.lat, search ? null : near?.lng],
    enabled: search || !!near,
    queryFn: ({ signal }) =>
      userApi.get<PlaceList>('/browse/places', {
        auth: false,
        signal,
        query: search ? { q: query } : { lat: near!.lat, lng: near!.lng },
        schema: 'placeListSchema',
      }),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}

/**
 * "Near Edappally, Ernakulam" for a GPS point, or null when nothing is near. A rough
 * fix (laptops, precise location off) only gives the district.
 * The point is rounded to about 100 m: enough for a name.
 */
export async function fetchPlaceName(
  at: { lat: number; lng: number; accuracy?: number },
  signal?: AbortSignal,
): Promise<string | null> {
  const { place } = await userApi.get<PlaceName>('/browse/place-name', {
    auth: false,
    signal,
    query: { lat: Number(at.lat.toFixed(3)), lng: Number(at.lng.toFixed(3)) },
    schema: 'placeNameSchema',
  });
  if (!place) return null;
  const rough = (at.accuracy ?? 0) > PLACES.NAME_ACCURACY_M;
  return rough ? `${place.district} district` : `Near ${placeLabel(place)}`;
}

/** The name of a pin in a form; undefined or null until (or unless) there is one. */
export function usePlaceName(at: { lat: number; lng: number } | null) {
  return useQuery({
    queryKey: ['place-name', at?.lat, at?.lng],
    enabled: !!at,
    queryFn: ({ signal }) => fetchPlaceName(at!, signal),
    staleTime: Infinity,
    retry: false,
  }).data;
}

// ─── Events (U-29 – U-33) ───────────────────────────────────────────

export type ListSort = 'popular' | 'distance' | 'newest';

export function useEventFeed(loc: BrowseLocation | null, radiusKm: Radius, sort: ListSort, q: string) {
  const query = q.trim();
  // Waits for the session so the first page after a reload carries `liked`.
  const session = useUserSession();
  return useInfiniteQuery({
    queryKey: ['events-feed', loc?.lat, loc?.lng, radiusKm, sort, query.length >= 2 ? query : null, sessionKey(session)],
    enabled: !!loc && session.status !== 'unknown',
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      userApi.get<EventFeedPage>('/browse/events', {
        signal,
        query: { lat: loc!.lat, lng: loc!.lng, radiusKm, sort, q: query.length >= 2 ? query : undefined, page: pageParam },
        schema: 'eventFeedPageSchema',
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useEvent(id: string) {
  const s = useUserSession();
  return useQuery({
    queryKey: ['event', id, s.user?.id ?? 'guest'],
    enabled: s.status !== 'unknown',
    queryFn: () => userApi.get<EventPage>(`/browse/events/${encodeURIComponent(id)}`, { schema: 'eventPageSchema' }),
  });
}

export function useEventPricing() {
  return useQuery({
    queryKey: ['event-pricing'],
    queryFn: () => userApi.get<EventPricing>('/events/pricing', { auth: false, schema: 'eventPricingSchema' }),
    staleTime: 60_000,
  });
}

export function useMyEvents() {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['my-events', uid],
    enabled,
    queryFn: () => userApi.get<MyEventList>('/events/mine', { schema: 'myEventListSchema' }),
  });
}

export function useMyEvent(id: string | null) {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['my-event', uid, id],
    enabled: enabled && !!id,
    queryFn: () => userApi.get<MyEvent>(`/events/mine/${id}`, { schema: 'myEventSchema' }),
  });
}

/** Daily views, likes and going of one of my events. */
export function useEventInsights(id: string) {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['event-insights', uid, id],
    enabled,
    queryFn: () =>
      userApi.get<EventInsights>(`/events/mine/${encodeURIComponent(id)}/insights`, {
        schema: 'eventInsightsSchema',
      }),
  });
}

export function useEventActions() {
  const qc = useQueryClient();
  const done = (e?: MyEvent) => {
    void qc.invalidateQueries({ queryKey: ['my-events'] });
    if (e) void qc.invalidateQueries({ queryKey: ['my-event'] });
    void qc.invalidateQueries({ queryKey: ['events-feed'] });
  };
  return {
    upload: async (file: File, onProgress: (f: number) => void) => {
      const t = await userApi.post<UploadTicket>('/events/uploads', { contentType: file.type, size: file.size }, { schema: 'uploadTicketSchema' });
      return uploadImage(t, file, (key) => userApi.post<Media>('/events/uploads/confirm', { key }, { schema: 'mediaSchema' }), onProgress);
    },
    create: async (body: EventInput) => {
      const e = await userApi.post<MyEvent>('/events', body, { schema: 'myEventSchema' });
      done(e);
      return e;
    },
    update: async (id: string, body: EventInput) => {
      const e = await userApi.put<MyEvent>(`/events/${id}`, body, { schema: 'myEventSchema' });
      done(e);
      return e;
    },
    remove: async (id: string) => {
      await userApi.delete(`/events/${id}`);
      done();
    },
    checkout: (id: string) => userApi.post<EventCheckout>(`/events/${id}/checkout`, {}, { schema: 'eventCheckoutSchema' }),
    verify: async (id: string, v: VerifyEventPaymentInput) => {
      const e = await userApi.post<MyEvent>(`/events/${id}/checkout/verify`, v, { schema: 'myEventSchema' });
      done(e);
      return e;
    },
    /** GST invoice (HTML, needs the token): opened as a script-free blob in a new tab. */
    openInvoice: (paymentId: string) =>
      openHtmlInNewTab(() => userApi.get<string>(`/events/payments/${encodeURIComponent(paymentId)}/invoice`)),
  };
}

// ─── Videos (U-24 – U-27) ───────────────────────────────────────────

export function useVideoFeed(loc: BrowseLocation | null, radiusKm: Radius, sort: ListSort | undefined) {
  return useInfiniteQuery({
    queryKey: ['videos-feed', loc?.lat, loc?.lng, radiusKm, sort ?? null],
    enabled: !!loc,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      userApi.get<VideoFeedPage>('/browse/videos', {
        auth: false,
        signal,
        query: { lat: loc!.lat, lng: loc!.lng, radiusKm, sort, page: pageParam },
        schema: 'videoFeedPageSchema',
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useMyVideos() {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['my-videos', uid],
    enabled,
    queryFn: () => userApi.get<MyVideoList>('/videos/mine', { schema: 'myVideoListSchema' }),
  });
}

export function useVideoActions() {
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: ['my-videos'] });
    void qc.invalidateQueries({ queryKey: ['videos-feed'] });
  };
  return {
    preview: (url: string) => userApi.post<VideoPreview>('/videos/preview', { url }, { schema: 'videoPreviewSchema' }),
    create: async (body: VideoInput) => {
      const v = await userApi.post<MyVideo>('/videos', body, { schema: 'myVideoSchema' });
      done();
      return v;
    },
    update: async (id: string, body: VideoUpdateInput) => {
      const v = await userApi.put<MyVideo>(`/videos/${id}`, body, { schema: 'myVideoSchema' });
      done();
      return v;
    },
    remove: async (id: string) => {
      await userApi.delete(`/videos/${id}`);
      done();
    },
  };
}

// ─── Coins and creator codes (CR-07 – CR-09) ────────────────────────

/** Coins and creator codes are for customer accounts only (`@Roles('user')`). */
export function useCoins() {
  const { enabled, uid, customer } = useAuthed();
  return useInfiniteQuery({
    queryKey: ['coins', uid],
    enabled: enabled && customer,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => userApi.get<CoinsPage>('/me/coins', { query: { cursor: pageParam }, schema: 'coinsPageSchema' }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useMyCreatorCode() {
  const { enabled, uid, customer } = useAuthed();
  return useQuery({
    queryKey: ['my-creator-code', uid],
    enabled: enabled && customer,
    queryFn: () => userApi.get<MyCreatorCode>('/me/creator-code', { schema: 'myCreatorCodeSchema' }),
  });
}

export function useEnterCreatorCode() {
  const qc = useQueryClient();
  return async (code: string) => {
    const r = await userApi.post<CreatorCodeResult>('/me/creator-code', { code }, { schema: 'creatorCodeResultSchema' });
    void qc.invalidateQueries({ queryKey: ['coins'] });
    void qc.invalidateQueries({ queryKey: ['my-creator-code'] });
    return r;
  };
}

export function useCodeLanding(code: string) {
  return useQuery({
    queryKey: ['code-landing', code],
    queryFn: () => userApi.get<CodeLanding>(`/c/${encodeURIComponent(code)}`, { auth: false, schema: 'codeLandingSchema' }),
  });
}

// ─── Creator programme (CR-01 – CR-04, CR-13) ───────────────────────

export function useMyCreator() {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['my-creator', uid],
    enabled,
    queryFn: () => userApi.get<MyCreator>('/me/creator', { schema: 'myCreatorSchema' }),
  });
}

/**
 * Whether this account is an approved creator, for the menus' creator shortcut. Customer
 * accounts only (shop accounts can't be creators); shares the cache with useMyCreator.
 */
export function useIsCreator(): boolean {
  const { enabled, uid, customer } = useAuthed();
  const me = useQuery({
    queryKey: ['my-creator', uid],
    enabled: enabled && customer,
    queryFn: () => userApi.get<MyCreator>('/me/creator', { schema: 'myCreatorSchema' }),
    staleTime: 5 * 60_000,
  });
  return customer && me.data?.state === 'approved';
}

export function useCreatorDashboard(days: 7 | 30 | 90, enabled: boolean) {
  const { uid } = useAuthed();
  return useQuery({
    queryKey: ['creator-dashboard', uid, days],
    enabled,
    queryFn: () => userApi.get<CreatorDashboard>('/creator/dashboard', { query: { days }, schema: 'creatorDashboardSchema' }),
    placeholderData: keepPreviousData,
  });
}

export function useCreatorActions() {
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: ['my-creator'] });
    void qc.invalidateQueries({ queryKey: ['creator-dashboard'] });
  };
  return {
    /** A private screenshot: PUT only, managers see it through short signed links. */
    uploadScreenshot: async (file: File, onProgress: (f: number) => void) => {
      const t = await userApi.post<UploadTicket>('/me/creator/uploads', { contentType: file.type, size: file.size }, { schema: 'uploadTicketSchema' });
      return uploadFile(t, file, onProgress);
    },
    apply: async (body: CreatorApplicationInput) => {
      const r = await userApi.post<MyCreator>('/me/creator/application', body, { schema: 'myCreatorSchema' });
      done();
      return r;
    },
    withdraw: async () => {
      await userApi.delete<MyCreator>('/me/creator/application', { schema: 'myCreatorSchema' });
      done();
    },
    updateProfile: async (body: UpdateCreatorProfileInput) => {
      const r = await userApi.put<CreatorDashboard>('/creator/profile', body, { schema: 'creatorDashboardSchema' });
      done();
      return r;
    },
  };
}

export function useCreatorReelRequests(loc: BrowseLocation | null, radiusKm: Radius, enabled: boolean) {
  const { uid } = useAuthed();
  return useInfiniteQuery({
    queryKey: ['creator-reel-requests', uid, loc?.lat, loc?.lng, radiusKm],
    enabled: enabled && !!loc,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      userApi.get<CreatorReelRequestPage>('/creator/reel-requests', {
        query: { lat: loc!.lat, lng: loc!.lng, radiusKm, page: pageParam },
        schema: 'creatorReelRequestPageSchema',
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

export const reelRequestTaps = {
  /** Counted once a day by the server; failures don't matter to the creator. */
  view: (id: string) => void userApi.post(`/creator/reel-requests/${id}/view`, {}).catch(() => undefined),
  contact: (id: string, via: 'call' | 'whatsapp') =>
    void userApi.post(`/creator/reel-requests/${id}/contact`, { via }).catch(() => undefined),
};

export function usePublicCreator(id: string) {
  return useQuery({
    queryKey: ['creator', id],
    queryFn: () => userApi.get<PublicCreator>(`/creators/${encodeURIComponent(id)}`, { auth: false, schema: 'publicCreatorSchema' }),
  });
}

export function useCreatorVideos(id: string) {
  return useQuery({
    queryKey: ['creator-videos', id],
    queryFn: () => userApi.get<VideoList>(`/creators/${encodeURIComponent(id)}/videos`, { auth: false, schema: 'videoListSchema' }),
  });
}

// ─── Appointments (U-35 – U-37) ─────────────────────────────────────

/**
 * A shop's booking days and sessions for one queue (doctor, chair, counter).
 * A picked queue that was switched off or removed meanwhile (NOT_FOUND) falls
 * back to the shop's first one; `data.queueId` says which is shown. Going from the tiles to
 * one doctor shows the tiles' answer (photos, names) until that doctor's days are here.
 */
export function useAvailability(slug: string, date: string | null, queueId: string | null = null) {
  const s = useUserSession();
  const qc = useQueryClient();
  return useQuery({
    queryKey: ['availability', slug, queueId, date, s.user?.id ?? 'guest'],
    queryFn: async () => {
      const get = (q: string | null, d: string | null) =>
        userApi.get<AppointmentAvailability>(`/browse/shops/${encodeURIComponent(slug)}/appointments`, {
          auth: false,
          query: { date: d ?? undefined, queueId: q ?? undefined },
          schema: 'appointmentAvailabilitySchema',
        });
      try {
        return await get(queueId, date);
      } catch (e) {
        if (queueId && isApiError(e, 'NOT_FOUND')) return get(null, null);
        throw e;
      }
    },
    placeholderData: (before) =>
      before ??
      qc
        .getQueriesData<AppointmentAvailability>({ queryKey: ['availability', slug] })
        .findLast(([, data]) => data)?.[1],
  });
}

export function useBookAppointment() {
  const qc = useQueryClient();
  return async (body: BookAppointmentInput) => {
    const a = await userApi.post<CustomerAppointment>('/appointments', body, { schema: 'customerAppointmentSchema' });
    void qc.invalidateQueries({ queryKey: ['availability'] });
    void qc.invalidateQueries({ queryKey: ['my-appointments'] });
    return a;
  };
}

export function useMyAppointments(when: 'upcoming' | 'past') {
  const { enabled, uid } = useAuthed();
  return useInfiniteQuery({
    queryKey: ['my-appointments', uid, when],
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      userApi.get<CustomerAppointmentPage>('/me/appointments', { query: { when, cursor: pageParam }, schema: 'customerAppointmentPageSchema' }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useCancelAppointment() {
  const qc = useQueryClient();
  return async (id: string, reason?: string) => {
    const a = await userApi.post<CustomerAppointment>(`/me/appointments/${id}/cancel`, reason ? { reason } : {}, { schema: 'customerAppointmentSchema' });
    void qc.invalidateQueries({ queryKey: ['my-appointments'] });
    void qc.invalidateQueries({ queryKey: ['availability'] });
    return a;
  };
}

export function useVideo(id: string, initial?: VideoCard) {
  return useQuery({
    queryKey: ['video', id],
    initialData: initial,
    queryFn: () => userApi.get<VideoCard>(`/browse/videos/${encodeURIComponent(id)}`, { auth: false, schema: 'videoCardSchema' }),
  });
}

/** Videos tagged to a shop (shop page). */
export function useShopVideos(slug: string) {
  return useQuery({
    queryKey: ['shop-videos', slug],
    queryFn: () => userApi.get<VideoList>(`/browse/shops/${encodeURIComponent(slug)}/videos`, { auth: false, schema: 'videoListSchema' }),
    staleTime: 60_000,
  });
}

export function useMyAppointment(id: string) {
  const { enabled, uid } = useAuthed();
  return useQuery({
    queryKey: ['my-appointments', uid, 'one', id],
    enabled,
    queryFn: () => userApi.get<CustomerAppointment>(`/me/appointments/${encodeURIComponent(id)}`, { schema: 'customerAppointmentSchema' }),
  });
}
