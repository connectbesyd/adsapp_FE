'use client';

import { RequireUser } from '@/components/require-user';
import { TicketScreen } from '@/features/help/help-screens';

export default function TicketPage() {
  return (
    <RequireUser what="this ticket" title="Ticket">
      <TicketScreen base="/help" />
    </RequireUser>
  );
}
