'use client';

import { adminTicketSchema } from '@adsapp/shared';
import { useParams } from 'next/navigation';
import { PageFailed, PageLoading } from '@/components/page-state';
import { AdminTicketView } from '@/features/people/ticket-view';
import { adminApi } from '@/lib/api';
import { useAct, useTicket, useTicketAssignees } from '@/lib/queries';
import { useAdminSession } from '@/lib/session';

/** One ticket (A-14): status, assignee, replies, internal notes. */
export default function TicketPage() {
  const { id } = useParams<{ id: string }>();
  const q = useTicket(id);
  const me = useAdminSession().user;
  const people = useTicketAssignees();
  const act = useAct();
  if (q.isPending) return <PageLoading title="Ticket" back={{ href: '/tickets', label: 'Back to tickets' }} kind="detail" />;
  if (q.isError) return <PageFailed title="Ticket" back={{ href: '/tickets', label: 'Back to tickets' }} onRetry={() => void q.refetch()} />;
  return (
    <AdminTicketView
      ticket={q.data}
      people={people.data ?? []}
      me={me ? { id: me.id, name: me.name ?? me.email ?? 'Me' } : null}
      onUpdate={async (patch) => void (await act(() => adminApi.patch(`/admin/tickets/${id}`, patch, { schema: adminTicketSchema }), ['ticket', 'tickets', 'overview'], patch.assignedToId === undefined ? 'Updated' : patch.assignedToId ? 'Ticket assigned' : 'Nobody has this ticket now'))}
      onReply={async (body, internal) => void (await act(() => adminApi.post(`/admin/tickets/${id}/messages`, { body, internal }, { schema: adminTicketSchema }), ['ticket', 'tickets']))}
    />
  );
}
