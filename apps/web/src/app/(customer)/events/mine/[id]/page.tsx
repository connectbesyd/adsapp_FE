'use client';

import { isApiError } from '@adsapp/api';
import { Card, ErrorState, Skeleton } from '@adsapp/ui';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { EventForm } from '@/features/events/event-form';
import { NoPostingInApp } from '@/features/events/no-posting-in-app';
import { usePayEvent } from '@/features/events/use-pay-event';
import { useCanBuy } from '@/lib/native';
import { useUserSession } from '@/lib/session';
import { useEventActions, useEventPricing, useMyEvent } from '@/queries/community';

/** Edit one of my events (U-32): GET /events/mine/:id, PUT /events/:id. */
export default function EditEventPage() {
  return (
    <RequireUser what="your events" title="My event">
      <EditEvent />
    </RequireUser>
  );
}

function EditEvent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const session = useUserSession();
  const event = useMyEvent(id);
  const pricing = useEventPricing();
  const actions = useEventActions();
  const { pay } = usePayEvent();
  const canBuy = useCanBuy();
  if (event.isPending) return <Skeleton className="h-96" />;
  // A malformed id is answered 400 BAD_REQUEST (ParseUUIDPipe): not found as well.
  const missing = isApiError(event.error, 'NOT_FOUND') || isApiError(event.error, 'BAD_REQUEST');
  if (event.isError)
    return (
      <Card>
        <ErrorState
          title={missing ? 'Event not found' : undefined}
          body={missing ? 'It may have been deleted.' : undefined}
          onRetry={missing ? undefined : () => void event.refetch()}
        />
      </Card>
    );
  if (event.data.state === 'draft' && !canBuy) return <NoPostingInApp />;
  return (
    <EventForm
      key={event.data.updatedAt}
      event={event.data}
      pricing={pricing.data ?? null}
      isOwner={session.user?.role === 'owner'}
      upload={actions.upload}
      onSave={async (body, andPay) => {
        const e = await actions.update(id, body);
        if (andPay) await pay(e);
        else toast.success('Saved');
        router.push('/events/mine');
      }}
    />
  );
}
