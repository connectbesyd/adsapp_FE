'use client';

import { PageFailed, PageLoading } from '@/components/page-state';
import { adminApi } from '@/lib/api';
import { useAct, usePlans } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';
import { SETTING_GROUPS } from './setting-groups';
import { SettingsView } from './settings-view';

/** Loads the settings (they come with the packages, so both pages share one request) and saves them. */
export function SettingsGroup({ slug }: { slug: string }) {
  const group = SETTING_GROUPS.find((g) => g.slug === slug)!;
  const q = usePlans();
  const role = useAdminRole()!;
  const act = useAct();
  if (q.isPending) return <PageLoading title={group.title} />;
  if (q.isError) return <PageFailed title={group.title} onRetry={() => void q.refetch()} />;
  return (
    <SettingsView
      group={group}
      settings={q.data.settings}
      role={role}
      onSave={async (s) => void (await act(() => adminApi.patch('/admin/settings', s), ['plans'], 'Settings saved'))}
    />
  );
}
