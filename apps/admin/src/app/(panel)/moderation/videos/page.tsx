'use client';

import { Spinner } from '@adsapp/ui';
import { Suspense } from 'react';
import { VideoQueue } from '@/features/moderation/video-queue';
import { useAdminRole } from '@/lib/session';

/** Video reports (A-11a). */
export default function Page() {
  const role = useAdminRole();
  if (!role) return null;
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
      <VideoQueue role={role} />
    </Suspense>
  );
}
