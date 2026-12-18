'use client';

import { Button } from '@adsapp/ui';

/** "Load more" under a card list; hidden on the last page. Tables use DataTable's own. */
export function LoadMore({ hasMore, loading, onLoadMore }: { hasMore?: boolean; loading?: boolean; onLoadMore?: () => void }) {
  if (!hasMore || !onLoadMore) return null;
  return (
    <Button variant="outline" className="self-center" loading={loading} onClick={onLoadMore}>
      Load more
    </Button>
  );
}
