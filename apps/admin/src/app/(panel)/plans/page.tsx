'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { PlansView } from '@/features/setup/plans-view';
import { adminApi } from '@/lib/api';
import { useAct, usePlans } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Packages and settings (A-09). */
export default function PlansPage() {
  const q = usePlans();
  const role = useAdminRole()!;
  const act = useAct();
  if (q.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (q.isError) return <Card><ErrorState onRetry={() => void q.refetch()} /></Card>;
  return (
    <PlansView
      data={q.data}
      role={role}
      onSavePlan={async (code, patch) => void (await act(() => adminApi.patch(`/admin/plans/${code}`, patch), ['plans'], 'Plan saved'))}
      onSavePackage={async (code, patch) => void (await act(() => adminApi.patch(`/admin/packages/${code}`, patch), ['plans'], 'Package saved'))}
      onSaveSettings={async (s) => void (await act(() => adminApi.patch('/admin/settings', s), ['plans'], 'Settings saved'))}
    />
  );
}
