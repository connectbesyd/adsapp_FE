'use client';

import { PageFailed, PageLoading } from '@/components/page-state';
import { PlansView } from '@/features/setup/plans-view';
import { adminApi } from '@/lib/api';
import { useAct, usePlans } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Packages and settings (A-09). */
export default function PlansPage() {
  const q = usePlans();
  const role = useAdminRole()!;
  const act = useAct();
  if (q.isPending) return <PageLoading title="Packages & settings" />;
  if (q.isError) return <PageFailed title="Packages & settings" onRetry={() => void q.refetch()} />;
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
