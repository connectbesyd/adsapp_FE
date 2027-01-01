'use client';

import { Card, EmptyState, Skeleton } from '@adsapp/ui';
import { Clapperboard } from '@/components/solid-icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { PageHeader } from '@/components/page-header';
import { RequireUser } from '@/components/require-user';
import { VideoForm } from '@/features/videos/video-form';
import { useMyCreator, useMyVideos, useVideoActions } from '@/queries/community';

/** Post a YouTube Short (U-25): POST /videos/preview, POST /videos. */
export default function NewVideoPage() {
  return (
    <RequireUser what="your videos" title="Post a video">
      <NewVideo />
    </RequireUser>
  );
}

function NewVideo() {
  const router = useRouter();
  const mine = useMyVideos();
  const creator = useMyCreator();
  const actions = useVideoActions();
  if (mine.isPending) return <Skeleton className="h-96" />;
  // The server decides who may post (creator programme rules); it still refuses on submit.
  if (mine.data && !mine.data.canPost)
    return (
      <div className="flex flex-col gap-2 sm:gap-4">
        <PageHeader title="Post a video" back={{ href: '/videos', label: 'All videos' }} />
        <Card>
          <EmptyState
            icon={<Clapperboard className="size-6" aria-hidden />}
            title={mine.data.reason === 'blocked' ? "You can't post videos" : 'Videos are for Adsapp creators'}
            body={mine.data.reason === 'blocked' ? 'Adsapp stopped this account from posting videos. Contact support.' : 'Apply to the creator programme with your YouTube channel to post reels.'}
            action={
              mine.data.reason === 'creator_required' ? (
                <Link href="/creator" className="text-primary-ink font-semibold hover:underline">
                  Join the creator programme
                </Link>
              ) : undefined
            }
          />
        </Card>
      </div>
    );
  return (
    <VideoForm
      isCreator={creator.data?.state === 'approved'}
      preview={actions.preview}
      onSave={async (body) => {
        await actions.create(body);
        toast.success('Your video is live');
        router.push('/videos/mine');
      }}
    />
  );
}
