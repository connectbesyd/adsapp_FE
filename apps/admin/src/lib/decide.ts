'use client';

import { type Approval } from '@adsapp/shared';
import { adminApi } from './api';
import { useAct } from './queries';

/** Approve or reject a request (A-15). Approving changes payments, packages, posts or an account, so those lists load again. */
export function useDecide() {
  const act = useAct();
  return async (a: Approval, approve: boolean, note: string) =>
    void (await act(
      () => adminApi.post(`/admin/approvals/${a.id}/${approve ? 'approve' : 'reject'}`, { note: note || null }),
      ['approvals', 'approval', 'overview', 'payments', 'subscriptions', 'moderation', 'event-moderation', 'shops', 'shop', 'users', 'user'],
      approve ? 'Approved' : 'Rejected',
    ));
}
