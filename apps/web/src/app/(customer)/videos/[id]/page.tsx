import { isApiError } from '@adsapp/api';
import { type VideoCard } from '@adsapp/shared';
import { type Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { serverApi } from '@/lib/api';
import { VideoPageClient } from './video-page-client';

/** Public, token-free; an unknown or removed video answers 404 (test report T-8). */
const getVideo = cache(async (id: string): Promise<VideoCard> => {
  try {
    return await serverApi.get<VideoCard>(`/browse/videos/${encodeURIComponent(id)}`, { auth: false, init: { next: { revalidate: 60 } } });
  } catch (e) {
    if (isApiError(e, 'NOT_FOUND') || isApiError(e, 'BAD_REQUEST') || isApiError(e, 'VALIDATION_FAILED')) notFound();
    throw e;
  }
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const v = await getVideo((await params).id);
  const title = v.caption || v.title;
  return { title, description: `${v.placeName} · on Adsapp`, openGraph: { title, images: v.thumbnailUrl ? [v.thumbnailUrl] : undefined } };
}

/** None built ahead; each is rendered on its first visit, then kept (60 s) like a static page. */
export const generateStaticParams = () => [];

/** A shared video link (U-19, U-24): GET /browse/videos/:id. */
export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VideoPageClient id={id} initial={await getVideo(id)} />;
}
