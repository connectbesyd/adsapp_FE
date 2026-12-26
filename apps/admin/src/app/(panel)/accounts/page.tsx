'use client';

import { type AdminInviteResult, type SetupLinkSent } from '@adsapp/shared';
import { toast } from 'sonner';
import { PageFailed, PageLoading } from '@/components/page-state';
import { AccountsView } from '@/features/setup/setup-views';
import { adminApi } from '@/lib/api';
import { useAccounts, useAct } from '@/lib/queries';

/** Admin accounts (A-02). */
export default function AccountsPage() {
  const q = useAccounts();
  const act = useAct();
  if (q.isPending) return <PageLoading title="Admin accounts" kind="rows" />;
  if (q.isError) return <PageFailed title="Admin accounts" onRetry={() => void q.refetch()} />;
  return (
    <AccountsView
      data={q.data}
      onInvite={async (v) => {
        const r = await act(() => adminApi.post<AdminInviteResult>('/admin/accounts', v), ['accounts']);
        if (r.emailSent) toast.success(`Invite sent to ${v.email}`);
        else toast.warning("The account was made but the email didn't send. Use “Resend link”.");
      }}
      onDisable={async (a) => void (await act(() => adminApi.post(`/admin/accounts/${a.id}/disable`, {}), ['accounts'], 'Disabled and logged out'))}
      onEnable={async (a) => void (await act(() => adminApi.post(`/admin/accounts/${a.id}/enable`, {}), ['accounts'], 'Enabled'))}
      onResend={async (a) => {
        const r = await act(() => adminApi.post<SetupLinkSent>(`/admin/accounts/${a.id}/setup-link`, {}), ['accounts']);
        if (r.emailSent) toast.success('Link sent');
        else toast.error("The email didn't send. Try again later.");
      }}
    />
  );
}
