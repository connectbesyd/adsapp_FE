import { Card, EmptyState } from '@adsapp/ui';
import Link from 'next/link';

/** Unknown or removed link: answered with HTTP 404 (test report T-8). */
export default function NotFound() {
  return (
    <Card>
      <EmptyState
        title="This video isn’t on Adsapp any more"
        body="It may have been removed, or the link may be wrong."
        action={<Link href="/videos" className="font-semibold text-primary-ink hover:underline">See videos near you</Link>}
      />
    </Card>
  );
}
