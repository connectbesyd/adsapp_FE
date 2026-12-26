'use client';

import { Suspense } from 'react';
import { PageLoading } from '@/components/page-state';
import { BannerQueue } from '@/features/moderation/banner-queue';
import { useAdminRole } from '@/lib/session';

/** Area banner moderation (A-11c): banners go live without review since 18 Dec 2026. */
export default function Page() {
  const role = useAdminRole();
  if (!role) return null;
  return (
    <Suspense fallback={<PageLoading title="Area banners" />}>
      <BannerQueue role={role} />
    </Suspense>
  );
}
