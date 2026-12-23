'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { addStaffSchema, type AddStaffInput, type StaffCredentials, type StaffList, type StaffMember } from '@adsapp/shared';
import { Button, Card, ConfirmDialog, EmptyState, Field, Input, Notice, Sheet, StickyActionBar } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { AtSign, Copy, Plus } from 'lucide-react';
import { User, Users } from '@/components/solid-icons';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { StaffPermissions, StaffPlanHero, StaffRow } from './staff-parts';

/**
 * Staff logins (S-18): login ID + a temporary password shown once; staff set
 * their own at first login. Staff can handle items, offers, coupons, orders
 * and redemptions — nothing else (enforced by the API).
 */
export function StaffView({
  list,
  planName = null,
  appointments = false,
  onAdd,
  onReset,
  onRemove,
}: {
  list: StaffList;
  /** "Premium", for "1 free login left on Premium"; null while billing loads. */
  planName?: string | null;
  /** The package includes Appointments: staff also run the token board. */
  appointments?: boolean;
  onAdd: (v: AddStaffInput) => Promise<StaffCredentials>;
  onReset: (s: StaffMember) => Promise<StaffCredentials>;
  onRemove: (s: StaffMember) => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const [creds, setCreds] = useState<StaffCredentials | null>(null);
  const [removing, setRemoving] = useState<StaffMember | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const full = list.limit.active >= list.limit.max;

  async function reset(s: StaffMember) {
    setBusy(s.id);
    setError(null);
    try {
      setCreds(await onReset(s));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const addButton = (className?: string) => (
    <Button size="lg" className={className} leftIcon={<Plus className="size-5" />} disabled={full} onClick={() => setAdding(true)}>
      Add staff
    </Button>
  );

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Phones: Add staff sits in the bar at the bottom instead (owner's design, 21 Dec 2026). */}
      <PageHeader title="Staff" subtitle="Let your team run the counter while you run the shop." actions={addButton('max-sm:hidden')} />
      <StaffPlanHero list={list} planName={planName} onAdd={() => setAdding(true)} />
      <StaffPermissions appointments={appointments} />
      {error && <Notice tone="danger">{error}</Notice>}
      <Card className="flex flex-col p-4 sm:p-6">
        <h2 className="text-ink border-line border-b pb-3 text-[17px] font-extrabold">Your team</h2>
        {list.staff.length === 0 ? (
          <EmptyState icon={<Users className="size-6" />} title="No staff yet" body={list.limit.max > 0 ? 'Add a login for each person who helps at your counter.' : undefined} />
        ) : (
          <ul className="divide-line flex flex-col divide-y">
            {list.staff.map((s, i) => (
              <StaffRow key={s.id} s={s} index={i} resetting={busy === s.id} onReset={() => void reset(s)} onRemove={() => setRemoving(s)} />
            ))}
          </ul>
        )}
      </Card>
      {list.limit.max > 0 && <StickyActionBar className="sm:hidden">{addButton('flex-1')}</StickyActionBar>}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add a staff login" size="sm">
        <AddStaffForm
          onSubmit={async (v) => {
            const c = await onAdd(v);
            setAdding(false);
            setCreds(c);
          }}
        />
      </Sheet>
      {/* The password is shown once: a stray tap outside or Esc mustn't lose it. "Done" closes it. */}
      <Sheet open={creds !== null} onClose={() => setCreds(null)} dismissible={false} title="Give these to your staff" description="The password is shown only now. They choose their own at first login." size="sm">
        {creds && <Credentials creds={creds} onDone={() => setCreds(null)} />}
      </Sheet>
      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={`Remove ${removing?.name ?? 'this login'}?`}
        body="They are logged out at once and can't log in again. Their name stays on past orders and redemptions."
        confirmLabel="Remove"
        tone="danger"
        loading={busy === 'remove'}
        onConfirm={() => {
          if (!removing) return;
          setBusy('remove');
          onRemove(removing)
            .catch((e: unknown) => setError(errorMessage(e)))
            .finally(() => {
              setBusy(null);
              setRemoving(null);
            });
        }}
      />
    </div>
  );
}

function AddStaffForm({ onSubmit }: { onSubmit: (v: AddStaffInput) => Promise<void> }) {
  const form = useForm<AddStaffInput>({ mode: 'onBlur', reValidateMode: 'onBlur', resolver: standardSchemaResolver(addStaffSchema), defaultValues: { name: '', username: undefined } });
  const { register, handleSubmit, formState } = form;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSubmit(v);
        } catch (e) {
          if (isApiError(e, 'STAFF_USERNAME_TAKEN')) form.setError('username', { message: 'That username is taken in your shop. Try another.' });
          else applyServerError(form, e);
        }
      })}
    >
      <Field label="Name" required error={formState.errors.name?.message}>
        {(p) => <Input icon={<User />} {...p} maxLength={80} {...register('name')} />}
      </Field>
      <Field label="Username" optional hint="Letters and numbers. Made from the name if empty." error={formState.errors.username?.message}>
        {(p) => <Input icon={<AtSign />} {...p} autoCapitalize="none" spellCheck={false} {...register('username', { setValueAs: (v: string) => (v ? v : undefined) })} />}
      </Field>
      <FormError errors={formState.errors} />
      <Button type="submit" size="lg" loading={formState.isSubmitting}>
        Create login
      </Button>
    </form>
  );
}

function Credentials({ creds, onDone }: { creds: StaffCredentials; onDone: () => void }) {
  const text = `Adsapp shop login\nLogin ID: ${creds.staff.loginId}\nTemporary password: ${creds.temporaryPassword}`;
  return (
    <div className="flex flex-col gap-4">
      <dl className="flex flex-col gap-3 rounded-card bg-subtle p-4">
        <div>
          <dt className="text-sm text-muted">Login ID</dt>
          <dd className="font-mono text-lg font-semibold">{creds.staff.loginId}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Temporary password</dt>
          <dd className="font-mono text-lg font-semibold tracking-wider">{creds.temporaryPassword}</dd>
        </div>
      </dl>
      <Button
        variant="outline"
        leftIcon={<Copy className="size-4" />}
        onClick={async () => {
          // navigator.clipboard is missing on plain-http pages, so this can throw.
          try {
            await navigator.clipboard.writeText(text);
            toast.success('Copied');
          } catch {
            toast.error("Couldn't copy. Select the text and copy it.");
          }
        }}
      >
        Copy both
      </Button>
      <Button onClick={onDone}>Done</Button>
    </div>
  );
}
