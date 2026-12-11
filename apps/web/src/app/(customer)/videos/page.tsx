'use client';

import { type VideoCard } from '@adsapp/shared';
import { useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { ReportSheet } from '@/features/report/report-sheet';
import { VideosFeedView } from '@/features/videos/video-views';
import { useBrowseLocation } from '@/lib/location';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { type ListSort, useVideoFeed } from '@/queries/community';

/** Videos near you (U-24): GET /browse/videos, 20 a page. */
export default function VideosPage() {
  const { location, radiusKm, ready } = useBrowseLocation();
  const [sort, setSort] = useState<ListSort | undefined>(undefined);
  const feed = useVideoFeed(location, radiusKm, sort);
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState<VideoCard | null>(null);
  return (
    <>
      <VideosFeedView
        origin={ready ? location : null}
        items={feed.data?.pages.flatMap((p) => p.items) ?? []}
        status={!ready || feed.isPending ? 'loading' : feed.isError ? 'error' : 'ready'}
        hasMore={!!feed.hasNextPage}
        loadingMore={feed.isFetchingNextPage}
        onLoadMore={() => void feed.fetchNextPage()}
        onRetry={() => void feed.refetch()}
        sort={sort ?? feed.data?.pages[0]?.sort ?? 'popular'}
        onSort={setSort}
        onReport={(v) => requireLogin(() => setReporting(v), 'Log in to report a video.')}
      />
      {reporting && (
        <ReportSheet open onClose={() => setReporting(null)} target={{ type: 'video', id: reporting.id, name: 'this video' }} onSubmit={sendReport} uploadPhoto={uploadReportPhoto} />
      )}
    </>
  );
}
