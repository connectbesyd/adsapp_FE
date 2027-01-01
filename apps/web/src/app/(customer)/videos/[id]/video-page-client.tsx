'use client';

import { isApiError } from '@adsapp/api';
import { type VideoCard } from '@adsapp/shared';
import { Card, cn, ErrorState, Skeleton } from '@adsapp/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { useLoginGate } from '@/features/auth/login-gate';
import { ReportSheet } from '@/features/report/report-sheet';
import { SHORTS_PAGE, ShortsLoading, ShortsViewer } from '@/features/videos/shorts-viewer';
import { useBrowseLocation } from '@/lib/location';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { useVideo } from '@/queries/community';

/** The video page's interactive part; the server already loaded the video. */
export function VideoPageClient({ id, initial }: { id: string; initial: VideoCard }) {
  const video = useVideo(id, initial);
  const { location } = useBrowseLocation();
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState(false);
  return (
    <div className={cn('flex w-full flex-col gap-4', !video.isError && SHORTS_PAGE)}>
      {/* On phones the player fills the screen and has its own back button. */}
      <div className={video.isSuccess ? 'hidden md:block' : undefined}>
        <PageHeader title="Video" className="sm:py-3" back={{ href: '/videos', label: 'All videos' }} />
      </div>
      {video.isPending ? (
        <>
          <Skeleton className="mx-auto aspect-[9/16] h-[calc(100dvh-14rem)] max-w-full md:hidden" />
          <ShortsLoading className="hidden md:flex" />
        </>
      ) : video.isError ? (
        <Card>
          {isApiError(video.error, 'NOT_FOUND') || isApiError(video.error, 'VALIDATION_FAILED') || isApiError(video.error, 'BAD_REQUEST') ? (
            <ErrorState
              title="This video isn't on Adsapp any more"
              body="It may have been removed."
            />
          ) : (
            <ErrorState onRetry={() => void video.refetch()} />
          )}
        </Card>
      ) : (
        <>
          <ShortsViewer
            items={[video.data]}
            origin={location}
            onReport={() => requireLogin(() => setReporting(true), 'Log in to report a video.')}
            phoneTop={
              <Link
                href="/videos"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-black/40 pr-4 pl-3 text-sm font-semibold text-white backdrop-blur-sm"
              >
                <ArrowLeft className="size-5" aria-hidden /> All videos
              </Link>
            }
          />
          <ReportSheet
            open={reporting}
            onClose={() => setReporting(false)}
            target={{ type: 'video', id: video.data.id, name: 'this video' }}
            onSubmit={sendReport}
            uploadPhoto={uploadReportPhoto}
          />
        </>
      )}
    </div>
  );
}
