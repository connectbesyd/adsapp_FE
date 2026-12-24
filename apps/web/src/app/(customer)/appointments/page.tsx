'use client';

import { useState } from 'react';
import { RequireUser, stateOf } from '@/components/require-user';
import { MyAppointmentsView } from '@/features/appointments/my-appointments';
import { useMyAppointments } from '@/queries/community';

/** My appointments (U-37): GET /me/appointments?when=, cursor pages. */
export default function AppointmentsPage() {
  return (
    <RequireUser what="your appointments" title="My appointments">
      <Appointments />
    </RequireUser>
  );
}

function Appointments() {
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const list = useMyAppointments(when);
  return (
    <MyAppointmentsView
      when={when}
      onWhen={setWhen}
      items={list.data?.pages.flatMap((p) => p.appointments) ?? []}
      state={stateOf(list)}
      onRetry={() => void list.refetch()}
      hasMore={!!list.hasNextPage}
      loadingMore={list.isFetchingNextPage}
      onLoadMore={() => void list.fetchNextPage()}
    />
  );
}
