'use client';

import { Spinner } from '@adsapp/ui';
import { Suspense } from 'react';
import { EventQueue } from '@/features/moderation/event-queue';
import { useAdminRole } from '@/lib/session';

/** Event reports (A-11b). */
export default function Page() {
  const role = useAdminRole();
  if (!role) return null;
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
      <EventQueue role={role} />
    </Suspense>
  );
}
