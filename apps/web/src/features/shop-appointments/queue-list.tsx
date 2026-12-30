'use client';

import { errorMessage } from '@adsapp/api';
import {
  APPOINTMENT_LIMITS,
  type AppointmentQueue,
  type AppointmentSettings,
  type CreateAppointmentQueueInput,
  scheduleHasSessions,
  type StaffMember,
  type UpdateAppointmentQueueInput,
} from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, Checkbox, ConfirmDialog, EmptyState, Field, IconButton, Input, Notice, Sheet, Switch, UsageMeter, cn } from '@adsapp/ui';
import { ArrowDown, ArrowUp, InfoIcon, Pencil, Plus, Stethoscope } from 'lucide-react';
import { UserRound } from '@/components/solid-icons';
import { PackagesLink } from '@/components/web-only';
import { useCanBuy } from '@/lib/native';
import { type BaseSyntheticEvent, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { applyServerError } from '@/lib/forms';

/** What a queue's row says about it: off, over the package limit, taking bookings, no sessions. */
function QueueBadge({ q }: { q: AppointmentQueue }) {
  if (q.overLimit) return <Badge tone="warning">Over package limit</Badge>;
  if (!q.active) return <Badge tone="neutral">Off</Badge>;
  if (!scheduleHasSessions(q.schedule)) return <Badge tone="warning">No sessions</Badge>;
  return q.open ? <Badge tone="success">Taking bookings</Badge> : <Badge tone="neutral">Not open</Badge>;
}

/**
 * The shop's queues (S-21): a clinic's doctors, a salon's chairs, a car
 * wash's bays. Tap one to edit its sessions below. The owner adds, edits,
 * reorders and deletes them; the package decides how many (`queueLimit`).
 */
export function QueueList({
  settings,
  isOwner,
  staff,
  selectedId,
  onSelect,
  onCreate,
  onUpdate,
  onDelete,
}: {
  settings: AppointmentSettings;
  isOwner: boolean;
  /** The shop's staff logins (owner only), to pick who handles a queue. */
  staff: StaffMember[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCreate: (v: CreateAppointmentQueueInput) => Promise<void>;
  onUpdate: (id: string, v: UpdateAppointmentQueueInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState<AppointmentQueue | 'new' | null>(null);
  const [moving, setMoving] = useState(false);
  const { queues, queueLimit } = settings;
  const full = queues.length >= queueLimit;
  const canBuy = useCanBuy();

  /** Swap with the neighbour, then save every queue whose place changed. */
  async function move(index: number, by: -1 | 1) {
    const order = [...queues];
    const [q] = order.splice(index, 1);
    order.splice(index + by, 0, q!);
    setMoving(true);
    try {
      for (const [i, x] of order.entries()) {
        if (x.sortOrder !== i) await onUpdate(x.id, { sortOrder: i });
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setMoving(false);
    }
  }

  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-6">
      <CardHeader
        title="Doctors, chairs or counters"
        action={
          isOwner && !full ? (
            <Button variant="soft" size="sm" leftIcon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
              Add
            </Button>
          ) : undefined
        }
      />
      <p className="text-muted -mt-1 text-sm">Each one has its own sessions and token numbers. Customers pick one, then a session.</p>
      {isOwner && queueLimit > 0 && <UsageMeter used={queues.length} limit={queueLimit} label="Your package allows" />}
      {canBuy && isOwner && full && queueLimit > 0 && (
        <p className="text-muted text-sm">
          To add more,{' '}
          <PackagesLink className="text-primary-ink font-semibold underline">choose a bigger package</PackagesLink>
          .
        </p>
      )}
      {queues.some((q) => q.overLimit) && (
        <Notice tone="warning">Some queues are over your package's limit and take no new bookings. Tokens already given stay valid.</Notice>
      )}
      {queues.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="size-6" aria-hidden />}
          title="Nothing to book yet"
          body={isOwner ? 'Add a doctor, chair or counter, then its weekly sessions.' : 'Ask the owner to add a doctor, chair or counter.'}
          action={
            isOwner && !full ? (
              <Button leftIcon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
                Add the first one
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {queues.map((q, i) => (
            <li key={q.id} className={cn('rounded-control flex items-center gap-2 border p-2', q.id === selectedId ? 'border-primary bg-primary-soft' : 'border-line')}>
              <button type="button" aria-pressed={q.id === selectedId} onClick={() => onSelect(q.id)} className="flex min-h-11 min-w-0 flex-1 flex-col items-start px-2 text-left">
                <span className="font-semibold break-words">{q.name}</span>
                {q.subtitle && <span className="text-muted text-sm">{q.subtitle}</span>}
                {/* Under the name, so a long name and the buttons still fit on a phone. */}
                <span className="mt-1">
                  <QueueBadge q={q} />
                </span>
              </button>
              {isOwner && (
                <div className="flex shrink-0 items-center">
                  {queues.length > 1 && (
                    <>
                      <IconButton label={`Move ${q.name} up`} tone="plain" size="sm" disabled={i === 0 || moving} onClick={() => void move(i, -1)}>
                        <ArrowUp className="size-4" />
                      </IconButton>
                      <IconButton label={`Move ${q.name} down`} tone="plain" size="sm" disabled={i === queues.length - 1 || moving} onClick={() => void move(i, 1)}>
                        <ArrowDown className="size-4" />
                      </IconButton>
                    </>
                  )}
                  <IconButton label={`Edit ${q.name}`} tone="plain" size="sm" onClick={() => setEditing(q)}>
                    <Pencil className="size-4" />
                  </IconButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <QueueSheet
          queue={editing === 'new' ? null : editing}
          staff={staff}
          onClose={() => setEditing(null)}
          onCreate={onCreate}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      )}
    </Card>
  );
}

interface QueueValues {
  name: string;
  subtitle: string;
  active: boolean;
  staffIds: string[];
}

/** Add or edit a queue: name, a line under it, on/off, the staff who handle it, delete. */
function QueueSheet({
  queue,
  staff,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: {
  queue: AppointmentQueue | null;
  staff: StaffMember[];
  onClose: () => void;
  onCreate: (v: CreateAppointmentQueueInput) => Promise<void>;
  onUpdate: (id: string, v: UpdateAppointmentQueueInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const form = useForm<QueueValues>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: { name: queue?.name ?? '', subtitle: queue?.subtitle ?? '', active: queue?.active ?? true, staffIds: queue?.staffIds ?? [] },
  });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { register, handleSubmit, formState, setError, setValue, control } = form;
  const [active, staffIds] = useWatch({ control, name: ['active', 'staffIds'] });

  // `active` and `staffIds` aren't registered inputs, so a server error put on them
  // would block handleSubmit until cleared: clear every old error first.
  const submit = (e?: BaseSyntheticEvent) => {
    form.clearErrors();
    return validSubmit(e);
  };
  const validSubmit = handleSubmit(async (v) => {
    const name = v.name.trim();
    const subtitle = v.subtitle.trim();
    if (name.length < 2) {
      setError('name', { message: 'Enter a name, like "Dr. Meera" or "Chair 2"' });
      return;
    }
    try {
      if (queue) {
        await onUpdate(queue.id, { name, subtitle: subtitle || null, active: v.active, staffIds: v.staffIds });
        toast.success(`${name} saved`);
      } else {
        await onCreate({ name, subtitle: subtitle || undefined });
        toast.success(`${name} added. Now set the weekly sessions.`);
      }
      onClose();
    } catch (e) {
      applyServerError(form, e);
    }
  });

  return (
    <>
      <Sheet open={!confirmDelete} onClose={onClose} title={queue ? `Edit ${queue.name}` : 'Add a doctor, chair or counter'} size="sm" dismissible={!formState.isSubmitting}>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Name" required hint='Customers see this, e.g. "Dr. Meera", "Chair 2", "Bay 1".' error={formState.errors.name?.message}>
            {(p) => <Input icon={<UserRound />} {...p} maxLength={APPOINTMENT_LIMITS.QUEUE_NAME_MAX} {...register('name')} />}
          </Field>
          <Field label="Line under the name" optional hint='e.g. "ENT · MBBS, MS" or "Ladies only".' error={formState.errors.subtitle?.message}>
            {(p) => <Input icon={<InfoIcon />} {...p} maxLength={APPOINTMENT_LIMITS.QUEUE_SUBTITLE_MAX} {...register('subtitle')} />}
          </Field>
          {queue && (
            <Switch
              label="Taking bookings"
              description="Off: hidden from customers. You can still add walk-ins, and tokens already given stay."
              checked={active}
              onChange={(on) => setValue('active', on)}
            />
          )}
          {queue && staff.length > 0 && (
            <fieldset className="flex flex-col">
              <legend className="text-sm font-bold text-ink">Staff who handle it</legend>
              <p className="text-muted text-sm">They see only the queues they're on. Staff on no queue see all of them.</p>
              {staff.map((s) => (
                <Checkbox
                  key={s.id}
                  label={`${s.name ?? s.loginId}${s.status === 'disabled' ? ' (paused)' : ''}`}
                  checked={staffIds.includes(s.id)}
                  onChange={(e) => setValue('staffIds', e.target.checked ? [...staffIds, s.id] : staffIds.filter((x) => x !== s.id))}
                />
              ))}
            </fieldset>
          )}
          <FormError errors={formState.errors} />
          <Button type="submit" size="lg" block loading={formState.isSubmitting}>
            {queue ? 'Save' : 'Add'}
          </Button>
          {queue && (
            <Button variant="ghost" className="text-danger" onClick={() => setConfirmDelete(true)}>
              Delete {queue.name}
            </Button>
          )}
        </form>
      </Sheet>
      {queue && (
        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          title={`Delete ${queue.name}?`}
          body="Customers can't book it any more. A queue with upcoming tokens can't be deleted: close its days on the token board first."
          confirmLabel="Delete"
          tone="danger"
          loading={deleting}
          onConfirm={() => {
            setDeleting(true);
            onDelete(queue.id)
              .then(() => {
                toast.success(`${queue.name} deleted`);
                onClose();
              })
              .catch((e: unknown) => {
                toast.error(errorMessage(e));
                setConfirmDelete(false);
              })
              .finally(() => setDeleting(false));
          }}
        />
      )}
    </>
  );
}
