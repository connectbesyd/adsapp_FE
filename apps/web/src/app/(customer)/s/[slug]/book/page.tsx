'use client';

import { useParams } from 'next/navigation';
import { BookScreen } from '@/features/appointments/book-screen';

/** Book a token (U-35): the shop's doctors, chairs or services as photo tiles; with only one, its booking page. */
export default function BookPage() {
  const { slug } = useParams<{ slug: string }>();
  return <BookScreen slug={slug} />;
}
