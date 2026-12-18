'use client';

import { Spinner } from '@adsapp/ui';
import { Suspense } from 'react';
import { BannerQueue } from '@/features/moderation/banner-queue';
import { useAdminRole } from '@/lib/session';

/** Area banner moderation (A-11c): banners go live without review since 18 Dec 2026. */
export default function Page() {
  const role = useAdminRole();
  if (!role) return null;
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
      <BannerQueue role={role} />
    </Suspense>
  );
}
