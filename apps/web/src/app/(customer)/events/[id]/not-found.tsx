import { Card, EmptyState } from '@adsapp/ui';
import Link from 'next/link';

/** Unknown or removed link: answered with HTTP 404 (test report T-8). */
export default function NotFound() {
  return (
    <Card>
      <EmptyState
        title="This event isn’t on Adsapp any more"
        body="It may have ended or been removed, or the link may be wrong."
        action={
          <Link href="/events" className="text-primary-ink font-semibold hover:underline">
            See events near you
          </Link>
        }
      />
    </Card>
  );
}
