'use client';

import { type EventPage } from '@adsapp/shared';
import { useEffect, useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { EventView } from '@/features/events/event-page';
import { ReportSheet } from '@/features/report/report-sheet';
import { useUserSession } from '@/lib/session';
import { trackEventView } from '@/lib/track';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { useEvent } from '@/queries/community';

export function EventPageClient({ initial }: { initial: EventPage }) {
  // Fetched again with the session for `liked`.
  const { data } = useEvent(initial.id);
  const event = data ?? initial;
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState(false);
  // Waits for the session: the poster's own visit must not count as a guest's.
  const sessionKnown = useUserSession().status !== 'unknown';
  useEffect(() => {
    if (sessionKnown) trackEventView(initial.id);
  }, [initial.id, sessionKnown]);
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
