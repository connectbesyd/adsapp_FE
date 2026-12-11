'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { EventForm } from '@/features/events/event-form';
import { usePayEvent } from '@/features/events/use-pay-event';
import { useUserSession } from '@/lib/session';
import { useEventActions, useEventPricing } from '@/queries/community';

/** Post an event (U-31): POST /events (draft), then pay to go live. */
export default function NewEventPage() {
  return (
    <RequireUser what="your events">
      <NewEvent />
    </RequireUser>
  );
}

function NewEvent() {
  const router = useRouter();
  const session = useUserSession();
  const pricing = useEventPricing();
  const actions = useEventActions();
  const { pay } = usePayEvent();
  return (
    <EventForm
      event={null}
      pricing={pricing.data ?? null}
      isOwner={session.user?.role === 'owner'}
      upload={actions.upload}
      onSave={async (body, andPay) => {
        const e = await actions.create(body);
        if (andPay) await pay(e);
        else toast.success('Draft saved. Pay for it to go live.');
        router.push('/events/mine');
      }}
    />
  );
}
