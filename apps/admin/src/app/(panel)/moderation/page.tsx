'use client';

import { type ModerationResult } from '@adsapp/shared';
import { useState } from 'react';
import { ModerationView } from '@/features/moderation/moderation-view';
import { adminApi } from '@/lib/api';
import { useAct, useModeration } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Reports queue (A-11). */
export default function ModerationPage() {
  const [view, setView] = useState<'open' | 'handled'>('open');
  const q = useModeration(view);
  const role = useAdminRole()!;
  const act = useAct();
  return (
    <ModerationView
      view={view}
      onViewChange={setView}
      groups={q.data?.pages.flatMap((p) => p.groups) ?? []}
      state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
      onRetry={() => void q.refetch()}
      hasMore={!!q.hasNextPage}
      loadingMore={q.isFetchingNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      role={role}
      onResolve={async (shopId, input) => void (await act(() => adminApi.post<ModerationResult>(`/admin/moderation/shops/${shopId}/resolve`, input), ['moderation', 'overview', 'shops', 'shop', 'shop-posts', 'approvals'], 'Done — the owner and reporters are told'))}
    />
  );
}
