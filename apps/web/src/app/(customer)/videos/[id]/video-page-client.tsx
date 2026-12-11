'use client';

import { isApiError } from '@adsapp/api';
import { Card, ErrorState, Skeleton } from '@adsapp/ui';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { useLoginGate } from '@/features/auth/login-gate';
import { ReportSheet } from '@/features/report/report-sheet';
import { VideoCard } from '@/features/videos/video-views';
import { useBrowseLocation } from '@/lib/location';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { useVideo } from '@/queries/community';

/** The video page's interactive part; the server checked the video exists. */
export function VideoPageClient({ id }: { id: string }) {
  const video = useVideo(id);
  const { location } = useBrowseLocation();
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <PageHeader title="Video" back={{ href: '/videos', label: 'All videos' }} />
      {video.isPending ? (
        <Skeleton className="aspect-[9/16]" />
      ) : video.isError ? (
        <Card>
          {isApiError(video.error, 'NOT_FOUND') || isApiError(video.error, 'VALIDATION_FAILED') ? (
            <ErrorState title="This video isn't on Adsapp any more" body="It may have been removed." />
          ) : (
            <ErrorState onRetry={() => void video.refetch()} />
          )}
        </Card>
      ) : (
        <>
          <VideoCard video={video.data} origin={location} onReport={() => requireLogin(() => setReporting(true), 'Log in to report a video.')} />
          <ReportSheet open={reporting} onClose={() => setReporting(false)} target={{ type: 'video', id: video.data.id, name: 'this video' }} onSubmit={sendReport} uploadPhoto={uploadReportPhoto} />
        </>
      )}
    </div>
  );
}
