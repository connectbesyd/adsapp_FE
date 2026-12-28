'use client';

import { Spinner } from '@adsapp/ui';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useRef } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { adminApi } from '@/lib/api';
import { lookupStore } from '@/lib/lookup-store';
import { useOverview } from '@/lib/queries';
import { useAdminRole, useAdminSession } from '@/lib/session';
import { useTeamAlerts } from '@/lib/team-alerts';

/**
 * Admin panel guard. The API logs admins out after 1 hour idle (A-01):
 * the next request answers SESSION_EXPIRED and this sends them to login.
 */
export default function PanelLayout({ children }: { children: ReactNode }) {
  const session = useAdminSession();
  const role = useAdminRole();
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const overview = useOverview();
  const alerts = useTeamAlerts();
  const wasIn = useRef(false);

  useEffect(() => {
    if (session.status === 'authenticated') wasIn.current = true;
    if (session.status === 'anonymous') {
      qc.clear();
      // The next person on this computer must not see what was looked up.
      lookupStore.set('');
      router.replace(`/login?${wasIn.current ? 'expired=1&' : ''}next=${encodeURIComponent(pathname)}`);
    }
  }, [session.status, router, pathname, qc]);

  if (session.status !== 'authenticated' || !role) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }
  return (
    <AdminShell
      role={role}
      name={session.user?.name ?? null}
      email={session.user?.email ?? null}
      counts={{ reports: overview.data?.openReports ?? 0, approvals: overview.data?.pendingApprovals ?? 0, tickets: overview.data?.unassignedTickets ?? 0 }}
      overview={overview.data}
      overviewFailed={overview.isError}
      alerts={alerts}
      onLogout={() => void adminApi.session.logout()}
    >
      {children}
    </AdminShell>
  );
}
