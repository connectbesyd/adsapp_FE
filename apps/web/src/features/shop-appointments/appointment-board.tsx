'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import type { AppointmentStatus, ShopAppointment, ShopAppointmentDay, ShopAppointmentSession } from '@adsapp/shared';
import { Button, Card, EmptyState, ErrorState, IconButton, Notice, Skeleton, Tabs } from '@adsapp/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CalendarClock, Settings } from '@/components/solid-icons';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/page-header';
import { dayLabel } from '@/features/appointments/customer-views';
import { clock } from '@/lib/format';
import { ReasonSheet, shiftDate, WalkInSheet } from './board-sheets';
import { SessionCard } from './session-card';

export { shiftDate } from './board-sheets';

const NEEDS_REASON: AppointmentStatus[] = ['rejected', 'cancelled'];

export type BoardQueue = ShopAppointmentDay['queues'][number];

/** What a close covers: one session, or whole days of one queue (`queueId`) or of every queue (`null`). */
type Closing = { session: ShopAppointmentSession; queueId: string } | { session: null; queueId: string | null };

/**
 * The token board (S-22): one tab per queue (a clinic's doctors, a salon's
 * chairs), the picked queue's sessions of a day with their tokens, exact
 * planned times (shop only), and the buttons the server allows (`nextStatuses`).
 */
export function AppointmentBoard({
  day,
  queueId,
  state,
  onRetry,
  onDate,
  onQueue,
  onStatus,
  onWalkIn,
  onClose,
  onReopen,
  unavailable,
}: {
  day: ShopAppointmentDay | undefined;
  /** The queue picked in the URL; the first one when null or no longer there. */
  queueId: string | null;
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  onDate: (d: string) => void;
  onQueue: (id: string) => void;
  onStatus: (a: ShopAppointment, status: AppointmentStatus, reason?: string) => Promise<void>;
  /** Resolves; rejects with SESSION_FULL { canAddExtra } when every token is taken. */
  onWalkIn: (queueId: string, session: ShopAppointmentSession, v: { name: string; phone?: string; extra: boolean }) => Promise<void>;
  /** `toDate` only for whole days: the last day closed (a doctor's leave). */
  onClose: (v: { queueId: string | null; session: ShopAppointmentSession | null; reason: string; toDate?: string }) => Promise<void>;
  onReopen: (queueId: string, session: ShopAppointmentSession) => Promise<void>;
  /** Set when bookings can't run (package missing etc.): shown above the board. */
  unavailable: React.ReactNode;
}) {
  const [acting, setActing] = useState<{ a: ShopAppointment; status: AppointmentStatus } | null>(null);
  const [walkIn, setWalkIn] = useState<{ session: ShopAppointmentSession; queue: BoardQueue } | null>(null);
  const [closing, setClosing] = useState<Closing | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function act(a: ShopAppointment, status: AppointmentStatus) {
    if (NEEDS_REASON.includes(status)) {
      setActing({ a, status });
      return;
    }
    setBusyId(a.id);
    try {
      await onStatus(a, status);
    } catch (e) {
      toast.error(isApiError(e, 'APPOINTMENT_STATE_INVALID') ? 'This booking already changed. Refreshed.' : errorMessage(e));
      onRetry();
    } finally {
      setBusyId(null);
    }
  }

  const date = day?.date;
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const queues = day?.queues ?? [];
  const queue = queues.find((q) => q.id === queueId) ?? queues[0];
  const several = queues.length > 1;
  const closingQueue = closing?.queueId ? queues.find((q) => q.id === closing.queueId) : undefined;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Appointments"
        subtitle={day?.pending ? `${day.pending} waiting for approval` : 'Tokens for the day'}
        actions={
          <Link href="/shop/appointments/settings" className="rounded-control border-line hover:bg-subtle inline-flex h-11 items-center gap-2 border px-3 font-semibold">
            <Settings className="size-4" aria-hidden /> Sessions & settings
          </Link>
        }
      />
      {unavailable}
      <Card className="flex items-center justify-between gap-2 p-2">
        <IconButton label="Previous day" tone="plain" disabled={!date} onClick={() => date && onDate(shiftDate(date, -1))}>
          <ChevronLeft className="size-5" />
        </IconButton>
        <div className="flex flex-col items-center">
          <span className="font-semibold">{date ? dayLabel(date) : '…'}</span>
          {date && date !== today && (
            <button type="button" className="text-primary-ink text-sm font-semibold hover:underline" onClick={() => onDate(today)}>
              Back to today
            </button>
          )}
        </div>
        <IconButton label="Next day" tone="plain" disabled={!date} onClick={() => date && onDate(shiftDate(date, 1))}>
          <ChevronRight className="size-5" />
        </IconButton>
      </Card>

      {state === 'loading' ? (
        <Skeleton className="h-64" />
      ) : state === 'error' || !day ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : !queue ? (
        <Card>
          <EmptyState icon={<CalendarClock className="size-6" aria-hidden />} title="No queues yet" body="Add a doctor, chair or counter in Sessions & settings." />
        </Card>
      ) : (
        <>
          {several && <Tabs label="Queue" items={queues.map((q) => ({ value: q.id, label: q.name }))} value={queue.id} onChange={onQueue} />}
          {queue.subtitle && <p className="text-muted -mt-2 text-sm">{queue.subtitle}</p>}
          {queue.overLimit ? (
            <Notice tone="warning">Over your package’s limit: customers can’t book here. Tokens already given stay valid.</Notice>
          ) : (
            !queue.active && <Notice tone="info">Switched off: customers can’t book here. You can still add walk-ins.</Notice>
          )}
          {queue.sessions.length === 0 ? (
            <Card>
              <EmptyState icon={<CalendarClock className="size-6" aria-hidden />} title="No sessions on this day" body="Set the sessions in Sessions & settings." />
            </Card>
          ) : (
            queue.sessions.map((s) => (
              <SessionCard
                key={s.start}
                s={s}
                busyId={busyId}
                onAct={act}
                onWalkIn={() => setWalkIn({ session: s, queue })}
                onClose={() => setClosing({ session: s, queueId: queue.id })}
                onReopen={() => onReopen(queue.id, s)}
              />
            ))
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setClosing({ session: null, queueId: queue.id })}>
              {several ? `Close ${queue.name} for the day or leave` : 'Close the day or for leave'}
            </Button>
            {several && (
              <Button variant="ghost" onClick={() => setClosing({ session: null, queueId: null })}>
                Close all queues
              </Button>
            )}
          </div>
        </>
      )}

      {acting && (
        <ReasonSheet
          title={acting.status === 'rejected' ? `Reject token ${acting.a.token}?` : `Cancel token ${acting.a.token}?`}
          note="The customer sees this reason."
          confirm={acting.status === 'rejected' ? 'Reject' : 'Cancel token'}
          onClose={() => setActing(null)}
          onSubmit={async (reason) => {
            try {
              await onStatus(acting.a, acting.status, reason);
              setActing(null);
            } catch (e) {
              if (isApiError(e, 'APPOINTMENT_STATE_INVALID')) {
                toast.error('This booking already changed. Refreshed.');
                setActing(null);
                onRetry();
                return;
              }
              throw e;
            }
          }}
        />
      )}
      {closing && date && (
        <ReasonSheet
          title={
            closing.session
              ? `Close ${several && closingQueue ? `${closingQueue.name} · ` : ''}${clock(closing.session.start)} – ${clock(closing.session.end)}?`
              : `Close ${closing.queueId === null ? 'all queues' : several && closingQueue ? closingQueue.name : 'bookings'} from ${dayLabel(date)}?`
          }
          note={`Tokens already given ${closing.session ? 'in this session' : 'on these days'} are cancelled and customers get this message. Reopening later doesn't bring cancelled tokens back.`}
          confirm="Close"
          rangeFrom={closing.session ? undefined : date}
          onClose={() => setClosing(null)}
          onSubmit={async (reason, toDate) => {
            await onClose({ queueId: closing.queueId, session: closing.session, reason, toDate });
            setClosing(null);
          }}
        />
      )}
      {walkIn && date && (
        <WalkInSheet
          session={walkIn.session}
          date={date}
          queueName={several ? walkIn.queue.name : undefined}
          onClose={() => setWalkIn(null)}
          onSubmit={(v) => onWalkIn(walkIn.queue.id, walkIn.session, v)}
        />
      )}
    </div>
  );
}
