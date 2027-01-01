'use client';

import { errorMessage } from '@adsapp/api';
import { type MyVideo } from '@adsapp/shared';
import { ConfirmDialog } from '@adsapp/ui';
import { useState } from 'react';
import { toast } from 'sonner';
import { RequireUser, stateOf } from '@/components/require-user';
import { MyVideosView } from '@/features/videos/video-views';
import { useMyVideos, useVideoActions } from '@/queries/community';

/** My videos (U-26): GET /videos/mine, DELETE /videos/:id. */
export default function MyVideosPage() {
  return (
    <RequireUser what="your videos" title="My videos">
      <MyVideos />
    </RequireUser>
  );
}

function MyVideos() {
  const mine = useMyVideos();
  const actions = useVideoActions();
  const [deleting, setDeleting] = useState<MyVideo | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <MyVideosView
        videos={mine.data?.items ?? []}
        state={stateOf(mine)}
        onRetry={() => void mine.refetch()}
        canPost={mine.data?.canPost ?? false}
        reason={mine.data?.reason ?? null}
        onDelete={setDeleting}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete this video from Adsapp?"
        body="It stays on YouTube."
        confirmLabel="Delete"
        tone="danger"
        loading={busy}
        onConfirm={() => {
          if (!deleting) return;
          setBusy(true);
          actions
            .remove(deleting.id)
            .then(() => {
              toast.success('Video deleted');
              setDeleting(null);
            })
            .catch((e: unknown) => toast.error(errorMessage(e)))
            .finally(() => setBusy(false));
        }}
      />
    </>
  );
}
