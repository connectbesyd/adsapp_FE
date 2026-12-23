'use client';

import { createTicketSchema, type CreateTicketInput, type Ticket, ticketMessageInputSchema, ticketRef, type TicketStatus, type TicketSummary } from '@adsapp/shared';
import { Badge, type BadgeTone, Button, Card, cn, EmptyState, Field, Input, Sheet, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { MessageSquare, Plus } from 'lucide-react';
import { LifeBuoy } from '@/components/solid-icons';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { When } from '@/components/when';
import { applyServerError } from '@/lib/forms';
import { ago, dateTime } from '@/lib/format';

const STATUS: Record<TicketStatus, { label: string; tone: BadgeTone }> = {
  open: { label: 'Open', tone: 'warning' },
  in_progress: { label: 'In progress', tone: 'primary' },
  resolved: { label: 'Resolved', tone: 'success' },
};

export function TicketStatusChip({ status }: { status: TicketStatus }) {
  return <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>;
}

/** Support tickets (S-16), shared by customers (/help) and shops (/shop/help). */
export function TicketsView({
  basePath,
  tickets,
  onCreate,
}: {
  basePath: string;
  tickets: TicketSummary[];
  onCreate: (v: CreateTicketInput) => Promise<string>;
}) {
  const [open, setOpen] = useState(false);
  const form = useForm<CreateTicketInput>({ mode: 'onBlur', reValidateMode: 'onBlur', resolver: standardSchemaResolver(createTicketSchema), defaultValues: { subject: '', body: '' } });
  const { register, handleSubmit, formState } = form;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Help and support" subtitle="Ask the Adsapp team. We usually reply within a day." actions={<Button leftIcon={<Plus className="size-4" />} onClick={() => setOpen(true)}>New ticket</Button>} />
      {tickets.length === 0 ? (
        <Card>
          <EmptyState icon={<LifeBuoy className="size-6" />} title="No tickets yet" body="Stuck with a coupon, an order or your account? Raise a ticket." />
        </Card>
      ) : (
        <Card className="flex flex-col divide-y divide-line">
          {tickets.map((t) => (
            <Link key={t.id} href={`${basePath}/tickets/${t.id}`} className="flex items-center gap-3 p-4 hover:bg-subtle sm:p-[18px]">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{t.subject}</p>
                <p className="text-sm text-muted">
                  {ticketRef(t.number)} · updated <When>{ago(t.updatedAt)}</When>
                </p>
              </div>
              <TicketStatusChip status={t.status} />
            </Link>
          ))}
        </Card>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="New ticket">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={handleSubmit(async (v) => {
            try {
              await onCreate(v);
              form.reset();
              setOpen(false);
            } catch (e) {
              applyServerError(form, e);
            }
          })}
        >
          <Field label="Subject" required error={formState.errors.subject?.message}>
            {(p) => <Input icon={<MessageSquare />} {...p} maxLength={120} {...register('subject')} />}
          </Field>
          <Field label="What happened?" required error={formState.errors.body?.message}>
            {(p) => <Textarea {...p} rows={5} maxLength={2000} {...register('body')} />}
          </Field>
          <FormError errors={formState.errors} />
          <Button type="submit" size="lg" loading={formState.isSubmitting}>
            Send
          </Button>
        </form>
      </Sheet>
    </div>
  );
}

export function TicketView({ basePath, ticket, onReply }: { basePath: string; ticket: Ticket; onReply: (body: string) => Promise<void> }) {
  const form = useForm<{ body: string }>({ mode: 'onBlur', reValidateMode: 'onBlur', resolver: standardSchemaResolver(ticketMessageInputSchema), defaultValues: { body: '' } });
  const { register, handleSubmit, formState } = form;
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title={ticket.subject} subtitle={ticketRef(ticket.number)} back={{ href: basePath, label: 'Back to tickets' }} actions={<TicketStatusChip status={ticket.status} />} />
      <Card className="flex flex-col gap-3 p-4 sm:p-[18px]">
        {ticket.messages.map((m) => (
          <div key={m.id} className={cn('flex max-w-[85%] flex-col gap-1 rounded-card px-4 py-3', m.from === 'customer' ? 'self-end bg-primary-soft' : 'self-start bg-canvas')}>
            <p className="text-sm font-semibold">{m.from === 'customer' ? 'You' : (m.authorName ?? 'Adsapp support')}</p>
            <p className="text-sm whitespace-pre-line">{m.body}</p>
            <p className="text-xs text-muted">{dateTime(m.createdAt)}</p>
          </div>
        ))}
      </Card>
      <Card className="p-4 sm:p-[18px]">
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={handleSubmit(async (v) => {
            try {
              await onReply(v.body);
              form.reset();
            } catch (e) {
              applyServerError(form, e);
            }
          })}
        >
          <Field label="Reply" required error={formState.errors.body?.message}>
            {(p) => <Textarea {...p} rows={3} maxLength={2000} {...register('body')} />}
          </Field>
          <FormError errors={formState.errors} />
          <Button type="submit" className="self-end" loading={formState.isSubmitting}>
            Send reply
          </Button>
        </form>
      </Card>
    </div>
  );
}
