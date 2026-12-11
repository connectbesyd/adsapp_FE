'use client';

import { Spinner } from '@adsapp/ui';
import { Suspense } from 'react';
import { BannerQueue } from '@/features/moderation/banner-queue';
import { useAdminRole } from '@/lib/session';

/** Area banner review (A-11c). */
export default function Page() {
  const role = useAdminRole();
  if (!role) return null;
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
      <BannerQueue role={role} />
    </Suspense>
  );
}
