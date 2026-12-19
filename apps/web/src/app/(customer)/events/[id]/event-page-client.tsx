'use client';

import { type EventPage } from '@adsapp/shared';
import { useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { EventView } from '@/features/events/event-page';
import { ReportSheet } from '@/features/report/report-sheet';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { useEvent } from '@/queries/community';

export function EventPageClient({ initial }: { initial: EventPage }) {
  // Fetched again with the session for `liked`.
  const { data } = useEvent(initial.id);
  const event = data ?? initial;
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState(false);
  return (
    <>
      <EventView
        event={event}
        onReport={() => requireLogin(() => setReporting(true), 'Log in to report an event.')}
      />
      <ReportSheet
        open={reporting}
        onClose={() => setReporting(false)}
        target={{ type: 'event', id: event.id, name: 'this event' }}
        onSubmit={sendReport}
        uploadPhoto={uploadReportPhoto}
      />
    </>
  );
}
