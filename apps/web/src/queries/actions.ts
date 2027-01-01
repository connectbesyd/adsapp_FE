'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import {
  type EventGoingState,
  type FollowState,
  type LikeState,
  type OpenReminderState,
  type SaveState,
  type TokenAlertPlace,
  type TokenAlertState,
  type WalletCoupon,
} from '@adsapp/shared';
import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useLoginGate } from '@/features/auth/login-gate';
import { unlockSound } from '@/features/coupons/scratch-sound';
import { showScratch } from '@/features/coupons/scratch-store';
import { userApi } from '@/lib/api';
import { useUserSession } from '@/lib/session';
import { track } from '@/lib/track';

/**
 * Get coupon (U-14): login at the moment of value, then a phone verified by a
 * WhatsApp code (decided 19 Dec 2026, so fake email accounts can't empty a
 * shop's coupons), then the server decides (one per person, sold out,
 * expired, own shop). A claimed coupon opens the scratch card, where the
 * customer scratches to see the code.
 */
export function useClaimCoupon() {
  const { requireLogin, verifiedPhone } = useLoginGate();
  const qc = useQueryClient();
  const router = useRouter();
  const [claimingId, setClaimingId] = useState<string | null>(null);

  function claim(c: { couponId: string; offerId: string; shopId: string }) {
    track('coupon_click', c.shopId, c.offerId);
    // Inside the tap: lets iPhones play the dispenser sound when the sheet opens.
    unlockSound();
    requireLogin(() => {
      void (async () => {
        const why = 'Coupons need a verified mobile number, so each person gets only their own.';
        if (!(await verifiedPhone(why))) return;
        setClaimingId(c.couponId);
        const post = () =>
          userApi.post<WalletCoupon>(
            `/coupons/${c.couponId}/claim`,
            {},
            { schema: 'walletCouponSchema' },
          );
        try {
          let w: WalletCoupon;
          try {
            w = await post();
          } catch (e) {
            // Our copy of the profile was out of date: verify, then try once more.
            if (
              !isApiError(e, 'PHONE_NOT_VERIFIED') ||
              !(await verifiedPhone(why, { recheck: true }))
            )
              throw e;
            w = await post();
          }
          showScratch(w);
        } catch (e: unknown) {
          if (isApiError(e, 'ALREADY_CLAIMED')) {
            toast.info(errorMessage(e), {
              action: { label: 'Open wallet', onClick: () => router.push('/wallet') },
            });
          } else toast.error(errorMessage(e));
        } finally {
          setClaimingId(null);
          void qc.invalidateQueries({ queryKey: ['shop'] });
          void qc.invalidateQueries({ queryKey: ['offer'] });
          void qc.invalidateQueries({ queryKey: ['wallet'] });
          void qc.invalidateQueries({ queryKey: ['nearby-coupons'] });
          // Not refetched now: that would reload every loaded feed page, one after another.
          markStale(qc, ['feed']);
        }
      })();
    }, 'Log in to get this coupon. It goes into your wallet.');
  }

  return { claim, claimingId };
}

/** Follow / unfollow (U-12). The follower count comes back from the server. */
export function useFollow() {
  const { requireLogin } = useLoginGate();
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  function toggle(shopId: string, following: boolean, onDone?: (s: FollowState) => void) {
    requireLogin(() => {
      setBusyId(shopId);
      const req = following
        ? userApi.delete<FollowState>(`/shops/${shopId}/follow`, { schema: 'followStateSchema' })
        : userApi.post<FollowState>(`/shops/${shopId}/follow`, {}, { schema: 'followStateSchema' });
      req
        .then((s) => {
          onDone?.(s);
          if (s.following) toast.success("Following — you'll hear about new offers");
        })
        .catch((e: unknown) => toast.error(errorMessage(e)))
        .finally(() => {
          setBusyId(null);
          void qc.invalidateQueries({ queryKey: ['shop'] });
          void qc.invalidateQueries({ queryKey: ['following'] });
        });
    }, 'Log in to follow shops and hear about their offers.');
  }

  return { toggle, busyId };
}

/**
 * Cached lists and pages that carry `liked` / `saved` keep the old value until
 * they are fetched again: mark them stale (without refetching the screen in
 * use, which would reload every loaded feed page) so the next screen that
 * shows them asks the server.
 */
function markStale(qc: QueryClient, keys: string[]) {
  for (const key of keys) void qc.invalidateQueries({ queryKey: [key], refetchType: 'none' });
}

/**
 * Like / unlike an offer or event (U-29). The heart turns at once; the
 * server's answer (liked + count) then replaces it, and a refusal (own shop,
 * ended post, too many taps) puts it back. Guests log in first.
 */
/** How long after a like answer older page data is ignored. */
const LIKE_SETTLE_MS = 5_000;

export function useLike(
  kind: 'offers' | 'events',
  id: string,
  initial: { liked: boolean | null; likeCount: number },
) {
  const { requireLogin } = useLoginGate();
  const qc = useQueryClient();
  const [state, setState] = useState<LikeState>({
    liked: initial.liked ?? false,
    likeCount: initial.likeCount,
  });
  const busy = useRef(false);
  /** When the server last answered a like or unlike (its answer is the truth). */
  const answeredAt = useRef(0);

  // A refetched page brings the server's numbers. Right after a like, a page
  // fetched before it (e.g. the refetch that logging in starts) can arrive
  // late with the old numbers, so those are skipped for a few seconds.
  useEffect(() => {
    if (busy.current || Date.now() - answeredAt.current < LIKE_SETTLE_MS) return;
    setState({ liked: initial.liked ?? false, likeCount: initial.likeCount });
  }, [initial.liked, initial.likeCount]);

  function send(like: boolean) {
    if (busy.current) return;
    busy.current = true;
    const before = state;
    setState({ liked: like, likeCount: Math.max(0, before.likeCount + (like ? 1 : -1)) });
    const req = like
      ? userApi.put<LikeState>(`/${kind}/${id}/like`, {}, { schema: 'likeStateSchema' })
      : userApi.delete<LikeState>(`/${kind}/${id}/like`, { schema: 'likeStateSchema' });
    req
      .then((s) => {
        answeredAt.current = Date.now();
        setState(s);
        markStale(
          qc,
          kind === 'offers'
            ? ['feed', 'offer', 'shop', 'premium-shops']
            : ['events-feed', 'event'],
        );
      })
      .catch((e: unknown) => {
        setState(before);
        toast.error(errorMessage(e));
      })
      .finally(() => {
        busy.current = false;
      });
  }

  const reason = kind === 'offers' ? 'Log in to like offers.' : 'Log in to like events.';
  return {
    liked: state.liked,
    likeCount: state.likeCount,
    /** The heart: like or unlike. */
    toggle: () => requireLogin(() => send(!state.liked), reason),
    /** Double-tap on the photo: only ever likes. */
    like: () => requireLogin(() => (state.liked ? undefined : send(true)), reason),
  };
}

/**
 * "I'm going" on an event (19 Dec 2026). The button turns at once and the
 * server's answer sets the count; a refusal (event ended, too many taps) puts
 * it back. Guests log in first.
 */
export function useGoing(id: string, initial: { going: boolean | null; goingCount: number }) {
  const { requireLogin } = useLoginGate();
  const qc = useQueryClient();
  const [state, setState] = useState<EventGoingState>({
    going: initial.going ?? false,
    goingCount: initial.goingCount,
  });
  const busy = useRef(false);
  const answeredAt = useRef(0);

  // Same as likes: a page fetched before the tap may arrive late with the old value.
  useEffect(() => {
    if (busy.current || Date.now() - answeredAt.current < LIKE_SETTLE_MS) return;
    setState({ going: initial.going ?? false, goingCount: initial.goingCount });
  }, [initial.going, initial.goingCount]);

  function send(go: boolean) {
    if (busy.current) return;
    busy.current = true;
    const before = state;
    setState({ going: go, goingCount: Math.max(0, before.goingCount + (go ? 1 : -1)) });
    const req = go
      ? userApi.put<EventGoingState>(`/events/${id}/going`, {}, { schema: 'eventGoingStateSchema' })
      : userApi.delete<EventGoingState>(`/events/${id}/going`, { schema: 'eventGoingStateSchema' });
    req
      .then((s) => {
        answeredAt.current = Date.now();
        setState(s);
        markStale(qc, ['event']);
      })
      .catch((e: unknown) => {
        setState(before);
        toast.error(errorMessage(e));
      })
      .finally(() => {
        busy.current = false;
      });
  }

  return {
    going: state.going,
    goingCount: state.goingCount,
    toggle: () => requireLogin(() => send(!state.going), "Log in to say you're going."),
  };
}

/**
 * Save / remove an offer or shop (U-39): a private list under Profile → Saved.
 * The bookmark turns at once; a refusal (ended offer, full list, too many
 * taps) puts it back. Guests log in first.
 */
export function useSave(kind: 'offers' | 'shops', id: string, initial: boolean | null) {
  const { requireLogin } = useLoginGate();
  const qc = useQueryClient();
  const router = useRouter();
  const [saved, setSaved] = useState(initial ?? false);
  const busy = useRef(false);
  const answeredAt = useRef(0);

  // Same as likes: a page fetched before the tap may arrive late with the old value.
  useEffect(() => {
    if (busy.current || Date.now() - answeredAt.current < LIKE_SETTLE_MS) return;
    setSaved(initial ?? false);
  }, [initial]);

  function send(save: boolean) {
    if (busy.current) return;
    busy.current = true;
    const before = saved;
    setSaved(save);
    const path = `/${kind}/${id}/save`;
    const req = save
      ? userApi.put<SaveState>(path, {}, { schema: 'saveStateSchema' })
      : userApi.delete<SaveState>(path, { schema: 'saveStateSchema' });
    req
      .then((s) => {
        answeredAt.current = Date.now();
        setSaved(s.saved);
        if (s.saved) {
          toast.success('Saved', {
            action: { label: 'View', onClick: () => router.push('/profile/saved') },
          });
        }
        void qc.invalidateQueries({ queryKey: ['saved', kind] });
        markStale(qc, kind === 'offers' ? ['feed', 'offer', 'shop'] : ['shop', 'shops']);
      })
      .catch((e: unknown) => {
        setSaved(before);
        toast.error(errorMessage(e));
      })
      .finally(() => {
        busy.current = false;
      });
  }

  const reason = kind === 'offers' ? 'Log in to save offers.' : 'Log in to save shops.';
  return { saved, toggle: () => requireLogin(() => send(!saved), reason) };
}

/**
 * "Remind me when it opens" on a closed shop's page (U-40): one bell notification when the shop
 * next opens. The button turns once the server has agreed, since it refuses a shop that has just
 * opened. Guests log in first.
 */
export function useOpenReminder(shopId: string, initial: boolean | null) {
  const { requireLogin } = useLoginGate();
  const qc = useQueryClient();
  const [on, setOn] = useState(initial ?? false);
  const [busy, setBusy] = useState(false);

  // Follow the shop page's own copy when it changes: after logging in, or once the reminder went out.
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setOn(initial ?? false);
  }

  async function send(next: boolean) {
    setBusy(true);
    try {
      const path = `/shops/${shopId}/open-reminder`;
      const schema = 'openReminderStateSchema';
      const s = next
        ? await userApi.put<OpenReminderState>(path, {}, { schema })
        : await userApi.delete<OpenReminderState>(path, { schema });
      setOn(s.on);
      if (s.on) toast.success("We'll tell you in your notifications when it opens.");
      markStale(qc, ['shop']);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return {
    on,
    busy,
    toggle: () => requireLogin(() => void send(!on), 'Log in to get a reminder.'),
  };
}

/**
 * "Tell me when one starts" on Book a token (U-41): one bell notification when a shop within this
 * distance of this place starts taking tokens. One alert per person, so asking here replaces an
 * earlier place or distance. Guests log in first.
 */
export function useTokenAlert(place: TokenAlertPlace) {
  const { requireLogin } = useLoginGate();
  const qc = useQueryClient();
  const loggedIn = useUserSession().status === 'authenticated';
  const [busy, setBusy] = useState(false);
  const { lat, lng, radiusKm } = place;
  const path = '/me/token-alert';
  const schema = 'tokenAlertStateSchema';
  const key = ['token-alert', lat, lng, radiusKm];
  const state = useQuery({
    queryKey: key,
    enabled: loggedIn,
    queryFn: ({ signal }) =>
      userApi.get<TokenAlertState>(path, { signal, query: { lat, lng, radiusKm }, schema }),
  });
  const on = loggedIn && !!state.data?.on;

  async function send(next: boolean) {
    setBusy(true);
    try {
      const s = next
        ? await userApi.put<TokenAlertState>(path, { lat, lng, radiusKm }, { schema })
        : await userApi.delete<TokenAlertState>(path, { schema });
      // The other places' answers are out of date now: there is only one alert.
      qc.removeQueries({ queryKey: ['token-alert'], type: 'inactive' });
      await qc.cancelQueries({ queryKey: key });
      qc.setQueryData(key, s);
      if (s.on) toast.success("We'll tell you in your notifications when a shop starts.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return {
    on,
    busy: busy || (loggedIn && state.isLoading),
    toggle: () => requireLogin(() => void send(!on), 'Log in and we can tell you.'),
  };
}
