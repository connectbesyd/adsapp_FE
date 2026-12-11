import { Card, EmptyState } from '@adsapp/ui';
import Link from 'next/link';

/** A record that doesn't exist (notFound() in a panel page), inside the admin shell. */
export default function PanelNotFound() {
  return (
    <Card>
      <EmptyState
        title="Not found"
        body="It may have been deleted, or the link is wrong."
        action={
          <Link href="/" className="inline-flex h-11 items-center rounded-control bg-primary px-4 font-semibold text-white hover:bg-primary-hover">
            Back to the overview
          </Link>
        }
      />
    </Card>
  );
}
