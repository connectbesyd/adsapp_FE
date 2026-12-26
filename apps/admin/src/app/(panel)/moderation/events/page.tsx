'use client';

import { Suspense } from 'react';
import { PageLoading } from '@/components/page-state';
import { EventQueue } from '@/features/moderation/event-queue';
import { useAdminRole } from '@/lib/session';

/** Event reports (A-11b). */
export default function Page() {
  const role = useAdminRole();
  if (!role) return null;
  return (
    <Suspense fallback={<PageLoading title="Reports" />}>
      <EventQueue role={role} />
    </Suspense>
  );
}
