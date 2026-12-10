import { Card, EmptyState } from '@adsapp/ui';
import Link from 'next/link';

export default function ShopNotFound() {
  return (
    <Card>
      <EmptyState
        title="This isn't on Adsapp right now"
        body="The shop or offer may be paused, ended, or the link may be wrong."
        action={<Link href="/" className="font-semibold text-primary-ink hover:underline">See offers near you</Link>}
      />
    </Card>
  );
}
