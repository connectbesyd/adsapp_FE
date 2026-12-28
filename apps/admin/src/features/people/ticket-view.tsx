'use client';

import { adminTicketReplySchema, ticketRef, type AdminTicket, type TicketMessage, type TicketStatus } from '@adsapp/shared';
import { Avatar, type BadgeTone, Button, Card, CardHeader, cn, FieldError, Segmented, Select, Textarea } from '@adsapp/ui';
import { errorMessage } from '@adsapp/api';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { ListFilter, Lock, UserCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { CalendarDays, Clock, Store, Ticket, UserRound } from '@/components/icons';
import { PageHeader } from '@/components/page-header';
import { StatusBadge, words } from '@/components/status';
import { InfoRow } from '@/components/tiles';
import { applyServerError } from '@/lib/forms';
import { date, dateTime, time } from '@/lib/format';

export const TICKET_TONE: Record<TicketStatus, BadgeTone> = { open: 'warning', in_progress: 'primary', resolved: 'success' };
const STATUS_TEXT: Record<TicketStatus, string> = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved' };

/** Messages from one person, one after another within 10 minutes, share one name and time. */
const GROUP_GAP_MS = 10 * 60_000;
const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

interface Group {
  key: string;
  day: string;
  author: string;
  mine: boolean;
  internal: boolean;
  messages: TicketMessage[];
}

function groupMessages(messages: TicketMessage[]): Group[] {
  const groups: Group[] = [];
  for (const m of messages) {
    const author = m.authorName ?? (m.from === 'adsapp' ? 'Adsapp' : 'Customer');
    const last = groups.at(-1);
    const prev = last?.messages.at(-1);
    if (
      last &&
      prev &&
      last.author === author &&
      last.internal === m.internal &&
      last.mine === (m.from === 'adsapp') &&
      last.day === dayKey(m.createdAt) &&
      new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < GROUP_GAP_MS
    ) {
      last.messages.push(m);
    } else {
      groups.push({ key: m.id, day: dayKey(m.createdAt), author, mine: m.from === 'adsapp', internal: m.internal, messages: [m] });
    }
  }
  return groups;
}

function dayLabel(iso: string): string {
  const key = dayKey(iso);
  if (key === dayKey(new Date().toISOString())) return 'Today';
  if (key === dayKey(new Date(Date.now() - 86_400_000).toISOString())) return 'Yesterday';
  return date(iso);
}

function MessageGroup({ g, customerRole }: { g: Group; customerRole: string }) {
  return (
    <div className={cn('flex gap-2.5', g.mine && 'flex-row-reverse')}>
      <Avatar name={g.author} size="xs" className={cn('mt-0.5', g.internal && 'bg-warning-soft text-ink')} />
      <div className={cn('flex max-w-[min(36rem,80%)] min-w-0 flex-col gap-1', g.mine ? 'items-end' : 'items-start')}>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <span className="font-semibold text-ink">{g.author}</span>
          {!g.mine && <span>· {customerRole}</span>}
          {g.internal && (
            <span className="inline-flex items-center gap-1 font-semibold text-warning">
              <Lock className="size-3" aria-hidden /> Internal note
            </span>
          )}
          <span>· {time(g.messages[0]!.createdAt)}</span>
        </p>
        {g.messages.map((m) => (
          <p
            key={m.id}
            title={dateTime(m.createdAt)}
            className={cn(
              'rounded-2xl px-3.5 py-2 text-[15px] leading-snug break-words whitespace-pre-line',
              g.internal ? 'border border-dashed border-warning bg-warning-soft' : g.mine ? 'bg-primary-soft text-ink' : 'bg-canvas',
              g.mine ? 'rounded-tr-md' : 'rounded-tl-md',
            )}
          >
            {m.body}
          </p>
        ))}
      </div>
    </div>
  );
}

interface Person {
  id: string;
  name: string | null;
  role?: string;
}

/** Me first, then the others by name; whoever has the ticket now is always in the list, also when their account was closed. */
function assigneeOptions(ticket: AdminTicket, people: Person[], me: Person | null): { id: string; label: string }[] {
  const label = (p: Person) => [p.name ?? 'No name', p.role && words(p.role)].filter(Boolean).join(' · ');
  const others = people.filter((p) => p.id !== me?.id).sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
  const rows = [...(me ? [{ id: me.id, label: `${me.name ?? 'Me'} (me)` }] : []), ...others.map((p) => ({ id: p.id, label: label(p) }))];
  const now = ticket.assignedTo;
  return now && !rows.some((r) => r.id === now.id) ? [...rows, { id: now.id, label: label(now) }] : rows;
}

/** One ticket (A-14): the conversation with its reply box, and the ticket's details beside it. */
export function AdminTicketView({ ticket, people, me, onUpdate, onReply }: { ticket: AdminTicket; /** Who it can be given to. */ people: Person[]; me: Person | null; onUpdate: (patch: { status?: TicketStatus; assignedToId?: string | null }) => Promise<void>; onReply: (body: string, internal: boolean) => Promise<void> }) {
  const form = useForm<{ body: string; internal: boolean }>({ mode: 'onBlur', reValidateMode: 'onBlur', resolver: standardSchemaResolver(adminTicketReplySchema) as never, defaultValues: { body: '', internal: false } });
  const [mode, setMode] = useState<'reply' | 'note'>('reply');
  // Status and assignee save on change; a refusal (role, unknown admin…) is shown, not dropped.
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const thread = useRef<HTMLDivElement>(null);
  const groups = groupMessages(ticket.messages);

  // Open at the newest message, and follow new ones.
  useEffect(() => {
    const el = thread.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [ticket.messages.length]);

  async function update(patch: { status?: TicketStatus; assignedToId?: string | null }) {
    setUpdating(true);
    setUpdateError(null);
    try {
      await onUpdate(patch);
    } catch (e) {
      setUpdateError(errorMessage(e));
    } finally {
      setUpdating(false);
    }
  }

  const send = form.handleSubmit(async (v) => {
    try {
      await onReply(v.body, mode === 'note');
      form.reset({ body: '', internal: mode === 'note' });
    } catch (e) {
      applyServerError(form, e);
    }
  });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={ticket.subject}
        subtitle={`${ticketRef(ticket.number)} · from ${ticket.createdBy.name ?? '—'}${ticket.shop ? ` · ${ticket.shop.name}` : ''}`}
        back={{ href: '/tickets', label: 'Back to tickets' }}
        actions={<StatusBadge tone={TICKET_TONE[ticket.status]}>{STATUS_TEXT[ticket.status]}</StatusBadge>}
      />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="flex h-[calc(100dvh-9rem)] min-h-[28rem] flex-col overflow-hidden lg:sticky lg:top-[84px] lg:h-[calc(100dvh-11.25rem)]">
          <div ref={thread} className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-5 sm:px-6" aria-label="Conversation">
            {groups.length === 0 && <p className="m-auto text-sm text-muted">No messages yet.</p>}
            {groups.map((g, i) => (
              <div key={g.key} className="flex flex-col gap-4">
                {g.day !== groups[i - 1]?.day && (
                  <div className="flex items-center gap-3 text-xs font-semibold text-muted" role="separator">
                    <span className="h-px flex-1 bg-line" />
                    {dayLabel(g.messages[0]!.createdAt)}
                    <span className="h-px flex-1 bg-line" />
                  </div>
                )}
                <MessageGroup g={g} customerRole={ticket.createdBy.role} />
              </div>
            ))}
          </div>
          <form noValidate onSubmit={(e) => void send(e)} className={cn('flex flex-col gap-2 border-t border-line p-3 sm:p-4', mode === 'note' && 'bg-warning-soft/40')}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Segmented
                label="Write"
                size="sm"
                value={mode}
                onChange={(m) => {
                  setMode(m);
                  form.setValue('internal', m === 'note');
                }}
                options={[
                  { value: 'reply', label: 'Reply to customer' },
                  { value: 'note', label: 'Internal note' },
                ]}
              />
              <span className="text-xs text-muted">{mode === 'note' ? 'Only the team sees this' : 'The customer gets a notification'}</span>
            </div>
            <Textarea
              aria-label={mode === 'note' ? 'Internal note' : 'Reply'}
              placeholder={mode === 'note' ? 'Write a note for the team…' : 'Write a reply…'}
              rows={3}
              maxLength={2000}
              className={cn('resize-y', mode === 'note' && 'border-warning')}
              {...form.register('body')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <FormError errors={form.formState.errors} />
            <div className="flex items-center justify-between gap-2">
              <span className="hidden text-xs text-muted sm:inline">Ctrl + Enter to send</span>
              <Button type="submit" size="sm" className="ml-auto" loading={form.formState.isSubmitting}>
                {mode === 'note' ? 'Add note' : 'Send reply'}
              </Button>
            </div>
          </form>
        </Card>
        <Card className="flex flex-col gap-4 p-4 sm:p-5">
          <CardHeader title="Details" />
          <label className="flex flex-col gap-1 text-sm font-medium">
            Status
            <Select icon={<ListFilter />} value={ticket.status} disabled={updating} onChange={(e) => void update({ status: e.target.value as TicketStatus })}>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
            </Select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Assigned to
            <Select icon={<UserCheck />} value={ticket.assignedTo?.id ?? ''} disabled={updating} onChange={(e) => void update({ assignedToId: e.target.value || null })}>
              <option value="">Nobody</option>
              {assigneeOptions(ticket, people, me).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </Select>
            <span className="text-xs font-normal text-muted">Whoever you pick gets an alert.</span>
          </label>
          {updateError && <FieldError>{updateError}</FieldError>}
          <dl className="flex flex-col gap-4 border-t border-line pt-4">
            <InfoRow icon={Ticket} label="Ticket">
              {ticketRef(ticket.number)}
            </InfoRow>
            <InfoRow icon={UserRound} label="From">
              <Link href={`/users/${ticket.createdBy.id}`} className="text-primary-ink hover:underline">
                {ticket.createdBy.name ?? '—'}
              </Link>{' '}
              <span className="font-normal text-muted">({ticket.createdBy.role})</span>
            </InfoRow>
            {ticket.shop && (
              <InfoRow icon={Store} label="Shop">
                <Link href={`/shops/${ticket.shop.id}`} className="text-primary-ink hover:underline">
                  {ticket.shop.name}
                </Link>
              </InfoRow>
            )}
            <InfoRow icon={CalendarDays} label="Opened">
              {dateTime(ticket.createdAt)}
            </InfoRow>
            <InfoRow icon={Clock} label="Last update">
              {dateTime(ticket.updatedAt)}
            </InfoRow>
          </dl>
        </Card>
      </div>
    </div>
  );
}
