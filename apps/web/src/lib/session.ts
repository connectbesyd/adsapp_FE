'use client';

import { type ApiClient, type SessionState } from '@adsapp/api';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { staffApi, userApi } from './api';
import { cartStore } from './cart';
import { locationStore } from './location';
import { clearRecentSearches } from './recent-searches';

const UNKNOWN: SessionState = { status: 'unknown', user: null };

function useClientSession(client: ApiClient): SessionState {
  return useSyncExternalStore(client.session.subscribe, client.session.get, () => UNKNOWN);
}

/**
 * Drops every cached query and mutation when a session ends or changes hands:
 * logout here or in another tab, a refresh the server refused, the staff
 * logout on a paused login, or another account after a refresh. The next
 * person on this device then never sees the last one's orders, shop data or
 * profile, even for the 30 s the cache would call them fresh. When the
 * customer/owner session ends, the cart (kept on the device) goes too, from
 * any logout button, with recent searches and a location picked from the
 * account's saved places. Logging in from guest keeps all of it. Mounted once, inside
 * the QueryClientProvider.
 */
export function useClearCacheOnSessionChange(): void {
  const qc = useQueryClient();
  useEffect(() => {
    const stops = [userApi, staffApi].map((client) => {
      let last = client.session.get().user?.id ?? null;
      return client.session.subscribe(() => {
        const id = client.session.get().user?.id ?? null;
        if (last !== null && id !== last) {
          qc.clear();
          if (client === userApi) {
            cartStore.clear();
            clearRecentSearches();
            locationStore.forgetSavedPlace();
          }
        }
        last = id;
      });
    });
    return () => stops.forEach((stop) => void stop());
  }, [qc]);
}

/** Customer or shop owner (OTP / Google login). */
export function useUserSession(): SessionState {
  return useClientSession(userApi);
}

/** Shop staff (login ID + password). */
export function useStaffSession(): SessionState {
  return useClientSession(staffApi);
}

/**
 * Who runs the shop dashboard in this browser: the owner's account if the
 * customer session is an owner, else a staff login. The API decides what
 * each may do (@ShopAccess); this only picks the session to send.
 */
export function useShopSession(): {
  status: SessionState['status'];
  client: ApiClient | null;
  role: 'owner' | 'staff' | null;
  name: string | null;
} {
  const user = useUserSession();
  const staff = useStaffSession();
  if (user.status === 'unknown' || staff.status === 'unknown') {
    return { status: 'unknown', client: null, role: null, name: null };
  }
  if (user.user?.role === 'owner') {
    return { status: 'authenticated', client: userApi, role: 'owner', name: user.user.name };
  }
  if (staff.user) {
    return { status: 'authenticated', client: staffApi, role: 'staff', name: staff.user.name };
  }
  return { status: 'anonymous', client: null, role: null, name: null };
}
