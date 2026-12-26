'use client';

import { useParams } from 'next/navigation';
import { PageFailed, PageLoading } from '@/components/page-state';
import { UserDetailView } from '@/features/people/people-views';
import { adminApi } from '@/lib/api';
import { useAct, useUser } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** One user (A-12): block, unblock, delete on request, report option. */
export default function UserPage() {
  const { id } = useParams<{ id: string }>();
  const q = useUser(id);
  const role = useAdminRole()!;
  const act = useAct();
  if (q.isPending) return <PageLoading title="User" back={{ href: '/users', label: 'Back to users' }} kind="detail" />;
  if (q.isError) return <PageFailed title="User" back={{ href: '/users', label: 'Back to users' }} onRetry={() => void q.refetch()} />;
  return (
    <UserDetailView
      user={q.data}
      role={role}
      onAction={async (a, reason) => {
        const call =
          a === 'allow-reports' || a === 'stop-reports'
            ? () => adminApi.post(`/admin/users/${id}/report-option`, { allowed: a === 'allow-reports' })
            : () => adminApi.post(`/admin/users/${id}/${a}`, { reason });
        await act(call, ['user', 'users'], 'Done');
      }}
    />
  );
}
