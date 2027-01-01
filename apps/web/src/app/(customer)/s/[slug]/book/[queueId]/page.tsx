'use client';

import { useParams } from 'next/navigation';
import { BookScreen } from '@/features/appointments/book-screen';

/** One doctor, chair or service (U-35): the photo on top, then the day and the time. */
export default function BookQueuePage() {
  const { slug, queueId } = useParams<{ slug: string; queueId: string }>();
  return <BookScreen key={queueId} slug={slug} queueId={queueId} />;
}
