'use client';

import { type SessionState } from '@adsapp/api';
import { type AdminRole } from '@adsapp/shared';
import { useSyncExternalStore } from 'react';
import { adminApi } from './api';

const UNKNOWN: SessionState = { status: 'unknown', user: null };

export function useAdminSession(): SessionState {
  return useSyncExternalStore(adminApi.session.subscribe, adminApi.session.get, () => UNKNOWN);
}

/** What the panel shows is by role (UX only); the API's @Roles decides. */
export function useAdminRole(): AdminRole | null {
  const role = useAdminSession().user?.role;
  return role === 'super_admin' || role === 'admin' || role === 'manager' || role === 'support' ? role : null;
}
