import { Card, EmptyState } from '@adsapp/ui';
import Link from 'next/link';
import { Mascot } from '@/components/mascot';

/** Any URL with no page (UX P1: no bare framework 404). */
export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10">
      <Card>
        <EmptyState
          art={<Mascot className="h-40" />}
          title="This page isn’t here"
          body="The link may be wrong, or the page was moved."
          action={
            <Link href="/" className="inline-flex h-11 items-center rounded-control bg-primary px-4 font-semibold text-white hover:bg-primary-hover">
              Back to the overview
            </Link>
          }
        />
      </Card>
    </main>
  );
}
