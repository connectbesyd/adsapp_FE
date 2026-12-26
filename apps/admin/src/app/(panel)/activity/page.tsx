'use client';

import { useState } from 'react';
import { type ActivityFilters, ActivityView } from '@/features/setup/setup-views';
import { useActivity } from '@/lib/queries';
import { useDebounced } from '@/lib/use-debounced';

/** India-day bounds as UTC ISO strings (the API's datetime filter takes no offset). */
const istStart = (d: string) => new Date(`${d}T00:00:00+05:30`).toISOString();
const istEnd = (d: string) => new Date(`${d}T23:59:59.999+05:30`).toISOString();

/** Activity log (A-16). */
export default function ActivityPage() {
  const [filters, setFilters] = useState<ActivityFilters>({ action: '', targetType: '', from: '', to: '' });
  const f = useDebounced(filters, 300);
  const q = useActivity({
    action: f.action,
    targetType: f.targetType,
    from: f.from ? istStart(f.from) : '',
    to: f.to ? istEnd(f.to) : '',
  });
  return <ActivityView entries={q.data?.pages.flatMap((p) => p.entries) ?? []} filters={filters} onFilters={setFilters} state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'} hasMore={!!q.hasNextPage} onLoadMore={() => void q.fetchNextPage()} onRetry={() => void q.refetch()} />;
}
