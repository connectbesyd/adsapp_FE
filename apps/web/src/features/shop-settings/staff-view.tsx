'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { addStaffSchema, type AddStaffInput, type StaffCredentials, type StaffList, type StaffMember } from '@adsapp/shared';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, Notice, Sheet, UsageMeter } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { Copy, KeyRound, Plus, Trash2, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { date } from '@/lib/format';

/**
 * Staff logins (S-18): login ID + a temporary password shown once; staff set
 * their own at first login. Staff can handle items, offers, coupons, orders
 * and redemptions — nothing else (enforced by the API).
 */
export function StaffView({
  list,
  onAdd,
  onReset,
  onRemove,
}: {
  list: StaffList;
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

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Staff" subtitle="Logins for people who help at your counter." actions={<Button leftIcon={<Plus className="size-4" />} disabled={full} onClick={() => setAdding(true)}>Add staff</Button>} />
      <Card className="flex flex-col gap-3 p-4 sm:p-5">
        <UsageMeter label="Staff logins on your plan" used={list.limit.active} limit={list.limit.max} />
        {list.limit.max === 0 && (
          <p className="text-sm text-muted">
            The Free plan has no staff logins. <Link href="/shop/billing" className="font-semibold text-primary-ink hover:underline">Upgrade</Link> to add one.
          </p>
        )}
        <p className="text-sm text-muted">Staff can manage items, offers and coupons, handle orders and redeem coupons. They can't change the shop profile, plan or staff, or see insights.</p>
      </Card>
      {error && <Notice tone="danger">{error}</Notice>}
      {list.staff.length === 0 ? (
        <Card>
          <EmptyState icon={<Users className="size-6" />} title="No staff yet" />
        </Card>
      ) : (
        <Card className="flex flex-col divide-y divide-line">
          {list.staff.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  {s.name ?? 'Staff'} {s.status === 'disabled' ? <Badge tone="warning">Paused by plan</Badge> : !s.hasLoggedIn && <Badge tone="neutral">Not logged in yet</Badge>}
                </p>
                <p className="font-mono text-sm text-muted">{s.loginId}</p>
                <p className="text-xs text-muted">Added {date(s.addedAt)}</p>
              </div>
              <Button variant="outline" size="sm" leftIcon={<KeyRound className="size-4" />} loading={busy === s.id} onClick={() => void reset(s)}>
                Reset password
              </Button>
              <Button variant="ghost" size="sm" aria-label={`Remove ${s.name ?? 'staff'}`} onClick={() => setRemoving(s)}>
                <Trash2 className="size-4 text-danger" />
              </Button>
            </div>
          ))}
        </Card>
      )}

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
      <Field label="Name" error={formState.errors.name?.message}>
        {(p) => <Input {...p} maxLength={80} {...register('name')} />}
      </Field>
      <Field label="Username" optional hint="Letters and numbers. Made from the name if empty." error={formState.errors.username?.message}>
        {(p) => <Input {...p} autoCapitalize="none" spellCheck={false} {...register('username', { setValueAs: (v: string) => (v ? v : undefined) })} />}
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
