'use client';

import { type ApiClient, type SessionState } from '@adsapp/api';
import { useSyncExternalStore } from 'react';
import { staffApi, userApi } from './api';

const UNKNOWN: SessionState = { status: 'unknown', user: null };

function useClientSession(client: ApiClient): SessionState {
  return useSyncExternalStore(client.session.subscribe, client.session.get, () => UNKNOWN);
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
