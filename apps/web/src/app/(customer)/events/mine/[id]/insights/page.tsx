'use client';

import { isApiError } from '@adsapp/api';
import { useParams } from 'next/navigation';
import { RequireUser, stateOf } from '@/components/require-user';
import { EventInsightsView } from '@/features/events/event-insights-view';
import { useEventInsights } from '@/queries/community';

/** How one of my events is doing: GET /events/mine/:id/insights. */
export default function EventInsightsPage() {
  return (
    <RequireUser what="your events" title="Event insights">
      <Insights />
    </RequireUser>
  );
}

function Insights() {
  const { id } = useParams<{ id: string }>();
  const insights = useEventInsights(id);
  const problem = isApiError(insights.error, 'EVENT_STATE_INVALID')
    ? 'not-live'
    : isApiError(insights.error, 'NOT_FOUND') || isApiError(insights.error, 'BAD_REQUEST')
      ? 'missing'
      : null;
  return (
    <EventInsightsView
      insights={insights.data ?? null}
      state={stateOf(insights)}
      problem={problem}
      onRetry={() => void insights.refetch()}
    />
  );
}
