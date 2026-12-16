'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import {
  APPOINTMENT_LIMITS,
  type AppointmentQueue,
  type AppointmentSchedule,
  type AppointmentSessionInput,
  appointmentScheduleSchema,
  planDaySessions,
  WEEKDAYS,
  type Weekday,
} from '@adsapp/shared';
import { Button, Card, CardHeader, IconButton, Input, Notice, TimeSelect } from '@adsapp/ui';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { dayLabel } from '@/features/appointments/customer-views';
import { clock } from '@/lib/format';

const DAY_NAMES: Record<Weekday, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };

/**
 * One queue's weekly sessions (owner, and staff who handle the queue). The
 * token preview uses the shared `planDaySessions`; the server checks and
 * numbers everything itself. Mount with `key={queue.id}` so switching queues
 * starts from that queue's saved schedule.
 */
export function QueueScheduleEditor({
  queue,
  showName,
  onSave,
}: {
  queue: AppointmentQueue;
  /** More than one queue: say whose sessions these are. */
  showName: boolean;
  onSave: (schedule: AppointmentSchedule) => Promise<void>;
}) {
  const [schedule, setSchedule] = useState<AppointmentSchedule>(queue.schedule);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function setDay(d: Weekday, list: AppointmentSessionInput[]) {
    setSchedule((s) => ({ ...s, [d]: list }));
  }

  async function save() {
    setIssues({});
    const r = appointmentScheduleSchema.safeParse(schedule);
    if (!r.success) {
      setIssues(Object.fromEntries(r.error.issues.map((i) => [i.path.join('.'), i.message])));
      return;
    }
    setSaving(true);
    try {
      await onSave(r.data);
      toast.success(showName ? `Sessions of ${queue.name} saved` : 'Sessions saved');
    } catch (e) {
      if (isApiError(e, 'VALIDATION_FAILED')) {
        // Paths come as "schedule.mon.1.end": keep "mon.1.end".
        setIssues(Object.fromEntries(e.issues.map((i) => [i.path.replace(/^schedule\./, ''), i.message])));
      }
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const issueFor = (prefix: string) => Object.entries(issues).find(([k]) => k === prefix || k.startsWith(`${prefix}.`))?.[1];

  return (
    <>
      <Card className="flex flex-col gap-4 p-4 sm:p-6">
        <CardHeader
          title={showName ? `Weekly sessions · ${queue.name}` : 'Weekly sessions'}
          action={
            <Button variant="ghost" size="sm" leftIcon={<Copy className="size-4" />} onClick={() => setSchedule((s) => Object.fromEntries(WEEKDAYS.map((d) => [d, s.mon.map((x) => ({ ...x }))])) as AppointmentSchedule)}>
              Copy Monday to all days
            </Button>
          }
        />
        {showName && <p className="text-muted -mt-2 text-sm">Each queue has its own sessions and its own token numbers.</p>}
        {queue.frozenDates.length > 0 && (
          <Notice tone="info">These days already have bookings and keep their old sessions: {queue.frozenDates.map((d) => dayLabel(d, false)).join(', ')}.</Notice>
        )}
        {WEEKDAYS.map((d) => {
          const list = schedule[d];
          const planned = planDaySessions(list.filter((s) => /^\d\d:\d\d$/.test(s.start) && /^\d\d:\d\d$/.test(s.end) && s.minutes > 0 && s.start < s.end));
          return (
            <fieldset key={d} className="border-line flex flex-col gap-2 border-t pt-3 first-of-type:border-t-0 first-of-type:pt-0">
              <legend className="sr-only">{DAY_NAMES[d]}</legend>
              <div className="flex items-center justify-between">
                <span className="font-semibold">{DAY_NAMES[d]}</span>
                {list.length < APPOINTMENT_LIMITS.SESSIONS_PER_DAY && (
                  <Button variant="soft" size="sm" leftIcon={<Plus className="size-4" />} onClick={() => setDay(d, [...list, { start: '09:00', end: '11:00', minutes: 10 }])}>
                    Add session
                  </Button>
                )}
              </div>
              {list.length === 0 && <p className="text-muted text-sm">Closed for bookings</p>}
              {list.map((s, i) => {
                const plan = planned.find((p) => p.start === s.start);
                const err = issueFor(`${d}.${i}`);
                return (
                  <div key={i} className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <TimeSelect aria-label={`${DAY_NAMES[d]} session ${i + 1} start`} step={15} value={s.start} onChange={(t) => setDay(d, list.map((x, j) => (j === i ? { ...x, start: t } : x)))} className="min-w-0 flex-1 basis-24 sm:w-auto sm:min-w-32 sm:flex-none" />
                      <span aria-hidden>–</span>
                      <TimeSelect aria-label={`${DAY_NAMES[d]} session ${i + 1} end`} step={15} endOfDay value={s.end} onChange={(t) => setDay(d, list.map((x, j) => (j === i ? { ...x, end: t } : x)))} className="min-w-0 flex-1 basis-24 sm:w-auto sm:min-w-32 sm:flex-none" />
                      <label className="flex items-center gap-1.5 text-sm">
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={APPOINTMENT_LIMITS.MIN_MINUTES}
                          max={APPOINTMENT_LIMITS.MAX_MINUTES}
                          aria-label="Minutes per person"
                          value={String(s.minutes)}
                          onChange={(e) => setDay(d, list.map((x, j) => (j === i ? { ...x, minutes: Number(e.target.value) } : x)))}
                          className="w-20"
                        />
                        min each
                      </label>
                      <IconButton label="Remove session" tone="plain" size="sm" className="ml-auto sm:ml-0" onClick={() => setDay(d, list.filter((_, j) => j !== i))}>
                        <Trash2 className="size-4" />
                      </IconButton>
                    </div>
                    {err ? (
                      <p role="alert" className="text-danger text-sm">
                        {err}
                      </p>
                    ) : (
                      plan && (
                        <p className="text-muted text-sm">
                          {clock(plan.start)}–{clock(plan.end)} · {plan.minutes} min · tokens #{plan.firstToken}–#{plan.firstToken + plan.tokenCount - 1}
                        </p>
                      )
                    )}
                  </div>
                );
              })}
              {issueFor(d) && !list.some((_, i) => issueFor(`${d}.${i}`)) && (
                <p role="alert" className="text-danger text-sm">
                  {issueFor(d)}
                </p>
              )}
            </fieldset>
          );
        })}
      </Card>
      {/* Sits on the phone nav, which is 4rem plus the home-indicator inset. */}
      <div className="border-line bg-surface fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t px-4 py-3 lg:sticky lg:bottom-0 lg:rounded-card lg:border">
        <div className="mx-auto flex max-w-[1100px] justify-end">
          {/* A long queue name is cut short instead of pushing the button off a phone screen. */}
          <Button size="lg" loading={saving} onClick={() => void save()} className="max-w-full min-w-0 shrink" title={showName ? `Save sessions of ${queue.name}` : undefined}>
            <span className="truncate">{showName ? `Save sessions of ${queue.name}` : 'Save sessions'}</span>
          </Button>
        </div>
      </div>
    </>
  );
}
