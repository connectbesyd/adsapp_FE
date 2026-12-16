'use client';

import { adminTicketSchema } from '@adsapp/shared';
import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useParams } from 'next/navigation';
import { AdminTicketView } from '@/features/people/people-views';
import { adminApi } from '@/lib/api';
import { useAccounts, useAct, useTicket } from '@/lib/queries';
import { useAdminSession } from '@/lib/session';

/** One ticket (A-14): status, assignee, replies, internal notes. */
export default function TicketPage() {
  const { id } = useParams<{ id: string }>();
  const q = useTicket(id);
  const me = useAdminSession().user;
  const accounts = useAccounts();
  const act = useAct();
  if (q.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (q.isError) return <Card><ErrorState onRetry={() => void q.refetch()} /></Card>;
  // Assignable people: me plus the accounts I can see.
  const admins = [...(me ? [{ id: me.id, name: `${me.name ?? me.email} (me)` }] : []), ...(accounts.data?.accounts.filter((a) => a.status === 'active' && a.id !== me?.id).map((a) => ({ id: a.id, name: a.name })) ?? [])];
  return (
    <AdminTicketView
      ticket={q.data}
      admins={admins}
      onUpdate={async (patch) => void (await act(() => adminApi.patch(`/admin/tickets/${id}`, patch, { schema: adminTicketSchema }), ['ticket', 'tickets'], 'Updated'))}
      onReply={async (body, internal) => void (await act(() => adminApi.post(`/admin/tickets/${id}/messages`, { body, internal }, { schema: adminTicketSchema }), ['ticket', 'tickets']))}
    />
  );
}
