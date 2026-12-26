'use client';

import { Suspense } from 'react';
import { PageLoading } from '@/components/page-state';
import { VideoQueue } from '@/features/moderation/video-queue';
import { useAdminRole } from '@/lib/session';

/** Video reports (A-11a). */
export default function Page() {
  const role = useAdminRole();
  if (!role) return null;
  return (
    <Suspense fallback={<PageLoading title="Reports" />}>
      <VideoQueue role={role} />
    </Suspense>
  );
}
