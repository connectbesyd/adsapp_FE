'use client';

import { isApiError } from '@adsapp/api';
import { Card, ErrorState, Skeleton } from '@adsapp/ui';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { AppointmentView } from '@/features/appointments/my-appointments';
import { useCancelAppointment, useMyAppointment } from '@/queries/community';

/** One booking (notification target): GET /me/appointments/:id, POST …/cancel. */
export default function AppointmentPage() {
  return (
    <RequireUser what="this booking" title="Booking">
      <Appointment />
    </RequireUser>
  );
}

function Appointment() {
  const { id } = useParams<{ id: string }>();
  const a = useMyAppointment(id);
  const cancel = useCancelAppointment();
  if (a.isPending) return <Skeleton className="h-72" />;
  if (a.isError)
    return (
      <Card>
        {isApiError(a.error, 'NOT_FOUND') || isApiError(a.error, 'VALIDATION_FAILED') || isApiError(a.error, 'BAD_REQUEST') ? <ErrorState title="Booking not found" body="It may belong to another account." /> : <ErrorState onRetry={() => void a.refetch()} />}
      </Card>
    );
  return (
    <AppointmentView
      a={a.data}
      onCancel={async (reason) => {
        try {
          await cancel(id, reason);
          toast.success('Booking cancelled');
        } finally {
          void a.refetch();
        }
      }}
    />
  );
}
