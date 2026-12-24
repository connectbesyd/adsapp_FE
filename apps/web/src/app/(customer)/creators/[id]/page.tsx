'use client';

import { isApiError } from '@adsapp/api';
import { Badge, Card, EmptyState, ErrorState, Skeleton } from '@adsapp/ui';
import { ExternalLink } from 'lucide-react';
import { Clapperboard, MapPin } from '@/components/solid-icons';
import { use, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { useLoginGate } from '@/features/auth/login-gate';
import { ReportSheet } from '@/features/report/report-sheet';
import { VideoCard } from '@/features/videos/video-views';
import { useBrowseLocation } from '@/lib/location';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { useCreatorVideos, usePublicCreator } from '@/queries/community';

/** A creator's public page (CR-04): GET /creators/:id and their live reels. */
export default function CreatorPublicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const creator = usePublicCreator(id);
  const videos = useCreatorVideos(id);
  const { location } = useBrowseLocation();
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Creator" back={{ href: '/videos', label: 'All videos' }} />
      {creator.isPending ? (
        <Skeleton className="h-36" />
      ) : creator.isError ? (
        <Card>
          {isApiError(creator.error, 'NOT_FOUND') ||
          isApiError(creator.error, 'VALIDATION_FAILED') ||
          isApiError(creator.error, 'BAD_REQUEST') ? (
            <ErrorState title="This creator isn't on Adsapp any more" />
          ) : (
            <ErrorState onRetry={() => void creator.refetch()} />
          )}
        </Card>
      ) : (
        <Card className="flex flex-col gap-2 p-4 sm:p-5">
          <p className="flex items-center gap-2 text-xl font-semibold">
            {creator.data.name} <Badge tone="primary">Adsapp creator</Badge>
          </p>
          <a
            href={creator.data.channelUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary-ink inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline"
          >
            {creator.data.channelHandle} on YouTube{' '}
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
          {creator.data.home && (
            <p className="text-muted flex items-center gap-1 text-sm">
              <MapPin className="size-3.5" aria-hidden /> {creator.data.home.name},{' '}
              {creator.data.home.district}
            </p>
          )}
          <p className="text-sm">{creator.data.bio}</p>
          <div className="flex flex-wrap gap-1.5">
            {creator.data.categories.map((c) => (
              <Badge key={c.id}>{c.name}</Badge>
            ))}
          </div>
        </Card>
      )}

      {videos.isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="aspect-[9/16]" />
          <Skeleton className="aspect-[9/16]" />
        </div>
      ) : videos.isError ? null : videos.data.items.length === 0 ? (
        <Card>
          <EmptyState icon={<Clapperboard className="size-6" aria-hidden />} title="No reels yet" />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videos.data.items.map((v) => (
            <VideoCard
              key={v.id}
              video={v}
              origin={location}
              onReport={() => requireLogin(() => setReporting(v.id), 'Log in to report a video.')}
            />
          ))}
        </div>
      )}
      <ReportSheet
        open={reporting !== null}
        onClose={() => setReporting(null)}
        target={{ type: 'video', id: reporting ?? '', name: 'this video' }}
        onSubmit={sendReport}
        uploadPhoto={uploadReportPhoto}
      />
    </div>
  );
}
