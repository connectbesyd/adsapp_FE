'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useParams, useRouter } from 'next/navigation';
import { useCreateTicket, useReplyTicket, useTicket, useTickets } from '@/queries/account';
import { TicketsView, TicketView } from './help-views';

/** Tickets list, for customers (/help) and shop owners (/shop/help). S-16. */
export function HelpScreen({ base }: { base: string }) {
  const tickets = useTickets();
  const create = useCreateTicket();
  const router = useRouter();
  return (
    <TicketsView
      basePath={base}
      tickets={tickets.data?.tickets ?? []}
      onCreate={async (v) => {
        const t = await create.mutateAsync(v);
        router.push(`${base}/tickets/${t.id}`);
        return t.id;
      }}
    />
  );
}

export function TicketScreen({ base }: { base: string }) {
  const { id } = useParams<{ id: string }>();
  const ticket = useTicket(id);
  const reply = useReplyTicket(id);
  if (ticket.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (ticket.isError) return <Card><ErrorState onRetry={() => void ticket.refetch()} /></Card>;
  return <TicketView basePath={base} ticket={ticket.data} onReply={async (b) => void (await reply.mutateAsync(b))} />;
}
