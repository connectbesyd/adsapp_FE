'use client';

import { errorMessage } from '@adsapp/api';
import { type MyEvent } from '@adsapp/shared';
import { ConfirmDialog } from '@adsapp/ui';
import { useState } from 'react';
import { toast } from 'sonner';
import { RequireUser, stateOf } from '@/components/require-user';
import { MyEventsView } from '@/features/events/event-views';
import { usePayEvent } from '@/features/events/use-pay-event';
import { rupees } from '@/lib/format';
import { useEventActions, useEventPricing, useMyEvents } from '@/queries/community';

/** My events (U-32): GET /events/mine. */
export default function MyEventsPage() {
  return (
    <RequireUser what="your events" title="My events">
      <MyEvents />
    </RequireUser>
  );
}

function MyEvents() {
  const events = useMyEvents();
  const pricing = useEventPricing();
  const actions = useEventActions();
  const { pay, payingId } = usePayEvent();
  const [deleting, setDeleting] = useState<MyEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const p = pricing.data;
  return (
    <>
      <MyEventsView
        events={events.data?.events ?? []}
        state={stateOf(events)}
        onRetry={() => void events.refetch()}
        priceLabel={p?.available ? rupees(p.priceWithGst) : null}
        payingId={payingId}
        onPay={(e) => void pay(e)}
        onDelete={setDeleting}
        onInvoice={(id) =>
          void actions.openInvoice(id).catch((e: unknown) => toast.error(errorMessage(e)))
        }
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete this event?"
        body={
          deleting?.paid
            ? 'It comes off Adsapp at once. The payment is not refunded.'
            : 'The draft is deleted.'
        }
        confirmLabel="Delete"
        tone="danger"
        loading={busy}
        onConfirm={() => {
          if (!deleting) return;
          setBusy(true);
          actions
            .remove(deleting.id)
            .then(() => {
              toast.success('Event deleted');
              setDeleting(null);
            })
            .catch((e: unknown) => toast.error(errorMessage(e)))
            .finally(() => setBusy(false));
        }}
      />
    </>
  );
}
