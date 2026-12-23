import { isApiError } from '@adsapp/api';
import { type EventPage } from '@adsapp/shared';
import { type Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { serverApi } from '@/lib/api';
import { EventPageClient } from './event-page-client';

/** A public, token-free fetch for server rendering and link previews (U-19). */
const getEvent = cache(async (id: string): Promise<EventPage> => {
  try {
    return await serverApi.get<EventPage>(`/browse/events/${encodeURIComponent(id)}`, {
      auth: false,
      init: { next: { revalidate: 60 } },
    });
  } catch (e) {
    if (
      isApiError(e, 'NOT_FOUND') ||
      isApiError(e, 'BAD_REQUEST') ||
      isApiError(e, 'VALIDATION_FAILED')
    )
      notFound();
    throw e;
  }
});

/** None built ahead; each is rendered on its first visit, then kept (60 s) like a static page. */
export const generateStaticParams = () => [];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const event = await getEvent((await params).id);
  const description = `${event.placeName} · on Adsapp`;
  const image = event.poster ?? event.images[0];
  return {
    title: event.title,
    description,
    openGraph: { title: event.title, description, images: image ? [image.sizes.lg] : undefined },
  };
}

export default async function EventRoute({ params }: { params: Promise<{ id: string }> }) {
  const event = await getEvent((await params).id);
  return <EventPageClient initial={event} />;
}
