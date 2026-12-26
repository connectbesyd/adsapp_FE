'use client';

import { useState } from 'react';
import { useDebounced } from '@/components/place-search';
import { EventsFeedView } from '@/features/events/event-views';
import { useBrowseLocation } from '@/lib/location';
import { type ListSort, useEventFeed } from '@/queries/community';

/** Events near you (U-30): GET /browse/events, 20 a page. */
export default function EventsPage() {
  const { location, radiusKm, ready } = useBrowseLocation();
  const [sort, setSort] = useState<ListSort>('popular');
  const [q, setQ] = useState('');
  const query = useDebounced(q);
  const feed = useEventFeed(location, radiusKm, sort, query);
  return (
    <EventsFeedView
      origin={ready ? location : null}
      items={feed.data?.pages.flatMap((p) => p.items) ?? []}
      status={!ready || feed.isPending ? 'loading' : feed.isError ? 'error' : 'ready'}
      hasMore={!!feed.hasNextPage}
      loadingMore={feed.isFetchingNextPage}
      onLoadMore={() => void feed.fetchNextPage()}
      onRetry={() => void feed.refetch()}
      sort={sort}
      onSort={setSort}
      q={q}
      onQ={setQ}
      correctedTo={feed.data?.pages[0]?.correctedTo}
    />
  );
}
