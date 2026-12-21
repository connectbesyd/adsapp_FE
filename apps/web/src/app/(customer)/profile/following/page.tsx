'use client';

import { errorMessage } from '@adsapp/api';
import { followStateSchema } from '@adsapp/shared';
import { Spinner } from '@adsapp/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { FollowingView } from '@/features/profile/following-view';
import { userApi } from '@/lib/api';
import { useFollowing } from '@/queries/account';

/** Shops I follow (U-12): mute or unfollow. */
export default function FollowingPage() {
  return (
    <RequireUser what="the shops you follow" title="Shops I follow">
      <Following />
    </RequireUser>
  );
}

function Following() {
  const list = useFollowing();
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const run = (id: string, p: Promise<unknown>) => {
    setBusyId(id);
    p.catch((e: unknown) => toast.error(errorMessage(e))).finally(() => {
      setBusyId(null);
      void qc.invalidateQueries({ queryKey: ['following'] });
    });
  };
  if (list.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  return (
    <FollowingView
      shops={list.data?.shops ?? []}
      busyId={busyId}
      onMute={(s, muted) => run(s.id, userApi.patch(`/shops/${s.id}/follow`, { muted }, { schema: followStateSchema }))}
      onUnfollow={(s) => run(s.id, userApi.delete(`/shops/${s.id}/follow`, { schema: followStateSchema }))}
    />
  );
}
