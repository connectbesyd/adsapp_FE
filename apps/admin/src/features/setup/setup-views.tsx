'use client';

import { errorMessage } from '@adsapp/api';
import {
  type ActivityLogEntry,
  type AdminAccount,
  type AdminAccountList,
  type AdminCategory,
  type AdminRole,
  type CategoryInput,
  categoryInputSchema,
  inviteAdminSchema,
  type InviteAdminInput,
} from '@adsapp/shared';
import {
  Badge,
  Button,
  ConfirmDialog,
  DateField,
  Field,
  Input,
  Notice,
  SearchInput,
  Select,
  Sheet,
} from '@adsapp/ui';
import { ArrowUpDown, ImageIcon, LinkIcon, Mail, Tag, User, UserCog } from 'lucide-react';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ROLE_LABEL } from '@/components/admin-shell';
import { type Column, DataTable, FilterBar } from '@/components/data-table';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { applyServerError } from '@/lib/forms';
import { dateTime } from '@/lib/format';

// ─── Categories (A-10) ─────────────────────────────────────────────

/**
 * Icon names the web app draws (apps/web/src/components/category-icon.tsx).
 * Any other name shows the plain shop icon.
 */
const CATEGORY_ICONS: { value: string; label: string }[] = [
  { value: 'shopping-basket', label: 'Basket (grocery)' },
  { value: 'utensils', label: 'Plate and fork (food)' },
  { value: 'cake', label: 'Cake' },
  { value: 'shirt', label: 'Shirt' },
  { value: 'footprints', label: 'Footprints (shoes)' },
  { value: 'smartphone', label: 'Phone' },
  { value: 'sparkles', label: 'Sparkles (beauty)' },
  { value: 'pill', label: 'Pill (pharmacy)' },
  { value: 'sofa', label: 'Sofa' },
  { value: 'gem', label: 'Gem' },
  { value: 'book-open', label: 'Book' },
  { value: 'wrench', label: 'Wrench (services)' },
  { value: 'store', label: 'Shop' },
];

const blankToUndefined = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
const blankToNull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);

/**
 * Shop categories. There are no cities or areas: shops can be anywhere in
 * India, and places are pincodes with live shops, built by the server.
 * Suspending hides a category from the shop wizard and customer filters;
 * shops already in it keep it.
 */
export function CategoriesView({
  categories,
  role,
  onSave,
  onSetActive,
}: {
  categories: AdminCategory[];
  role: AdminRole;
  onSave: (id: string | null, v: CategoryInput) => Promise<void>;
  onSetActive: (c: AdminCategory, active: boolean) => Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);
  const [suspending, setSuspending] = useState<AdminCategory | null>(null);
  const [busy, setBusy] = useState(false);
  const editable = role !== 'support';
  const run = (p: Promise<void>) => p.catch((e: unknown) => setError(errorMessage(e)));
  const catCols: Column<AdminCategory>[] = [
    { key: 'o', header: 'Order', align: 'right', cell: (c) => c.sortOrder },
    {
      key: 'n',
      header: 'Category',
      cell: (c) => (
        <div className="flex flex-col">
          <span className="font-semibold">{c.name}</span>
          <span className="text-muted text-xs">
            {c.slug} · icon {c.icon ?? '—'}
          </span>
        </div>
      ),
    },
    { key: 's', header: 'Shops', align: 'right', cell: (c) => c.shopCount },
    {
      key: 'st',
      header: 'Status',
      cell: (c) => (
        <Badge tone={c.isActive ? 'success' : 'warning'}>
          {c.isActive ? 'Active' : 'Suspended'}
        </Badge>
      ),
    },
    {
      key: 'x',
      header: '',
      cell: (c) =>
        editable ? (
          <div className="flex justify-end gap-1">
            <Button size="sm" variant="ghost" onClick={() => setEditing(c)}>
              Edit
            </Button>
            {c.isActive ? (
              <Button
                size="sm"
                variant="ghost"
                className="text-danger"
                onClick={() => setSuspending(c)}
              >
                Suspend
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => void run(onSetActive(c, true))}>
                Restore
              </Button>
            )}
          </div>
        ) : null,
    },
  ];
  const nextOrder = categories.reduce((m, c) => Math.max(m, c.sortOrder + 1), 0);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Categories"
        subtitle="Shops can be anywhere in India. Places are pincodes with live shops; the server builds them every hour."
        actions={editable && <Button onClick={() => setEditing('new')}>Add category</Button>}
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <DataTable columns={catCols} rows={categories} rowKey={(c) => c.id} caption="Categories" />
      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add a category' : `Edit ${editing?.name ?? ''}`}
        description="Shop owners pick it in the setup wizard; customers filter by it."
        size="sm"
      >
        {editing !== null && (
          <CategoryForm
            key={editing === 'new' ? 'new' : editing.id}
            category={editing === 'new' ? null : editing}
            nextOrder={nextOrder}
            onSubmit={async (v) => {
              await onSave(editing === 'new' ? null : editing.id, v);
              setEditing(null);
            }}
          />
        )}
      </Sheet>
      <ConfirmDialog
        open={suspending !== null}
        onClose={() => setSuspending(null)}
        title={`Suspend ${suspending?.name ?? ''}?`}
        body={`New shops can't pick it and customers won't see it as a filter. ${suspending?.shopCount ?? 0} shop(s) already in it keep it. You can restore it later.`}
        confirmLabel="Suspend"
        tone="danger"
        loading={busy}
        onConfirm={() => {
          setBusy(true);
          void run(onSetActive(suspending!, false)).finally(() => {
            setBusy(false);
            setSuspending(null);
          });
        }}
      />
    </div>
  );
}

function CategoryForm({
  category,
  nextOrder,
  onSubmit,
}: {
  category: AdminCategory | null;
  nextOrder: number;
  onSubmit: (v: CategoryInput) => Promise<void>;
}) {
  const form = useForm<CategoryInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(categoryInputSchema),
    defaultValues: {
      name: category?.name ?? '',
      slug: category?.slug,
      icon: category?.icon ?? null,
      sortOrder: category?.sortOrder ?? nextOrder,
      isActive: category?.isActive ?? true,
    },
  });
  const { errors } = form.formState;
  const icons =
    category?.icon && !CATEGORY_ICONS.some((i) => i.value === category.icon)
      ? [...CATEGORY_ICONS, { value: category.icon, label: category.icon }]
      : CATEGORY_ICONS;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit(async (v) => {
        try {
          await onSubmit(v);
        } catch (e) {
          applyServerError(form, e);
        }
      })}
    >
      <Field label="Name" required error={errors.name?.message}>
        {(p) => <Input icon={<Tag />} {...p} maxLength={60} {...form.register('name')} />}
      </Field>
      <Field
        label="Slug"
        optional
        hint={
          category
            ? 'Used in links and filters. Changing it breaks old links.'
            : 'Leave empty to make one from the name.'
        }
        error={errors.slug?.message}
      >
        {(p) => (
          <Input
            icon={<LinkIcon />}
            {...p}
            maxLength={60}
            placeholder="e.g. pet-supplies"
            {...form.register('slug', { setValueAs: blankToUndefined })}
          />
        )}
      </Field>
      <Field label="Icon" optional error={errors.icon?.message}>
        {(p) => (
          <Select
            icon={<ImageIcon />}
            {...p}
            {...form.register('icon', { setValueAs: blankToNull })}
          >
            <option value="">Shop (default)</option>
            {icons.map((i) => (
              <option key={i.value} value={i.value}>
                {i.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field
        label="Order"
        optional
        hint="Smaller numbers come first."
        error={errors.sortOrder?.message}
      >
        {(p) => (
          <Input
            icon={<ArrowUpDown />}
            {...p}
            type="number"
            inputMode="numeric"
            min={0}
            max={1000}
            {...form.register('sortOrder', { valueAsNumber: true })}
          />
        )}
      </Field>
      <FormError errors={errors} />
      <Button type="submit" size="lg" loading={form.formState.isSubmitting}>
        {category ? 'Save' : 'Add category'}
      </Button>
    </form>
  );
}

// ─── Admin accounts (A-02) ─────────────────────────────────────────

/** Each role manages only the roles below it; the API sends `assignableRoles` and refuses the rest. */
export function AccountsView({
  data,
  onInvite,
  onDisable,
  onEnable,
  onResend,
}: {
  data: AdminAccountList;
  onInvite: (v: InviteAdminInput) => Promise<void>;
  onDisable: (a: AdminAccount, reason: string) => Promise<void>;
  onEnable: (a: AdminAccount) => Promise<void>;
  onResend: (a: AdminAccount) => Promise<void>;
}) {
  const [inviting, setInviting] = useState(false);
  const [disabling, setDisabling] = useState<AdminAccount | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = (p: Promise<void>) => p.catch((e: unknown) => setError(errorMessage(e)));
  const form = useForm<InviteAdminInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(inviteAdminSchema),
    defaultValues: { email: '', name: '', role: data.assignableRoles.at(-1) ?? 'support' },
  });
  const cols: Column<AdminAccount>[] = [
    {
      key: 'n',
      header: 'Name',
      cell: (a) => (
        <div className="flex flex-col">
          <span className="font-semibold">{a.name ?? '—'}</span>
          <span className="text-muted text-xs">{a.email}</span>
        </div>
      ),
    },
    { key: 'r', header: 'Role', cell: (a) => ROLE_LABEL[a.role] },
    {
      key: 's',
      header: 'Status',
      cell: (a) => (
        <Badge
          tone={a.status === 'active' ? 'success' : a.status === 'invited' ? 'warning' : 'neutral'}
        >
          {a.status}
        </Badge>
      ),
    },
    {
      key: 'l',
      header: 'Last login',
      cell: (a) => (a.lastLoginAt ? dateTime(a.lastLoginAt) : '—'),
    },
    { key: 'b', header: 'Invited by', cell: (a) => a.createdBy?.name ?? 'Server script' },
    {
      key: 'x',
      header: '',
      cell: (a) => (
        <div className="flex justify-end gap-1">
          {a.status !== 'disabled' && (
            <Button size="sm" variant="ghost" onClick={() => void run(onResend(a))}>
              {a.status === 'invited' ? 'Resend link' : 'Reset password'}
            </Button>
          )}
          {a.status === 'disabled' ? (
            <Button size="sm" variant="ghost" onClick={() => void run(onEnable(a))}>
              Enable
            </Button>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              className="text-danger"
              onClick={() => setDisabling(a)}
            >
              Disable
            </Button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Admin accounts"
        subtitle="You can manage only the roles below yours."
        actions={
          data.assignableRoles.length > 0 && (
            <Button onClick={() => setInviting(true)}>Invite</Button>
          )
        }
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <DataTable
        columns={cols}
        rows={data.accounts}
        rowKey={(a) => a.id}
        empty="No accounts you can manage."
        caption="Admin accounts"
      />
      <Sheet
        open={inviting}
        onClose={() => setInviting(false)}
        title="Invite an admin"
        description="They get a one-time link (48 hours) to set their own password."
        size="sm"
      >
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit(async (v) => {
            try {
              await onInvite(v);
              form.reset();
              setInviting(false);
            } catch (e) {
              applyServerError(form, e);
            }
          })}
        >
          <Field label="Name" required error={form.formState.errors.name?.message}>
            {(p) => <Input icon={<User />} {...p} {...form.register('name')} />}
          </Field>
          <Field label="Work email" required error={form.formState.errors.email?.message}>
            {(p) => <Input {...p} icon={<Mail />} type="email" {...form.register('email')} />}
          </Field>
          <Field label="Role" required error={form.formState.errors.role?.message}>
            {(p) => (
              <Select icon={<UserCog />} {...p} {...form.register('role')}>
                {data.assignableRoles.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <FormError errors={form.formState.errors} />
          <Button type="submit" size="lg" loading={form.formState.isSubmitting}>
            Send invite
          </Button>
        </form>
      </Sheet>
      <ReasonDialog
        open={disabling !== null}
        onClose={() => setDisabling(null)}
        title={`Disable ${disabling?.name ?? disabling?.email}?`}
        body="They are logged out at once and can't log in until enabled."
        confirmLabel="Disable"
        required={false}
        onConfirm={(r) => onDisable(disabling!, r)}
      />
    </div>
  );
}

// ─── Activity log (A-16) ───────────────────────────────────────────

export interface ActivityFilters {
  action: string;
  targetType: string;
  from: string;
  to: string;
}

export function ActivityView({
  entries,
  filters,
  onFilters,
  state,
  hasMore,
  onLoadMore,
}: {
  entries: ActivityLogEntry[];
  filters: ActivityFilters;
  onFilters: (f: ActivityFilters) => void;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
}) {
  const cols: Column<ActivityLogEntry>[] = [
    {
      key: 't',
      header: 'When',
      cell: (e) => <span className="whitespace-nowrap">{dateTime(e.createdAt)}</span>,
    },
    {
      key: 'w',
      header: 'Who',
      cell: (e) =>
        e.actor ? (
          <div className="flex flex-col">
            <span className="font-semibold">{e.actor.name ?? e.actor.email}</span>
            <span className="text-muted text-xs">
              {e.actor.role.replace('_', ' ')}
              {e.ip ? ` · ${e.ip}` : ''}
            </span>
          </div>
        ) : (
          <span className="text-muted">System</span>
        ),
    },
    {
      key: 'a',
      header: 'Action',
      cell: (e) => <code className="bg-subtle rounded px-1.5 py-0.5 text-xs">{e.action}</code>,
    },
    {
      key: 'g',
      header: 'Target',
      cell: (e) => (
        <span className="text-xs">
          {e.targetType} · <span className="font-mono">{e.targetId.slice(0, 8)}</span>
        </span>
      ),
    },
    {
      key: 'c',
      header: 'Before → after',
      cell: (e) => (
        <span className="text-muted block max-w-80 font-mono text-xs break-words">
          {JSON.stringify(e.before) ?? '—'} →{' '}
          <span className="text-ink">{JSON.stringify(e.after) ?? '—'}</span>
        </span>
      ),
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Activity log" subtitle="Every admin action, kept for a year." />
      <FilterBar>
        <SearchInput
          aria-label="Action starts with"
          placeholder="Action, e.g. shop. or admin.invite"
          value={filters.action}
          onChange={(e) => onFilters({ ...filters, action: e.target.value })}
          className="h-10 w-64"
        />
        <SearchInput
          aria-label="Target type"
          placeholder="Target type, e.g. shop"
          value={filters.targetType}
          onChange={(e) => onFilters({ ...filters, targetType: e.target.value })}
          className="h-10 w-48"
        />
        <div className="flex flex-col gap-1 text-sm font-medium">
          <span aria-hidden>From</span>
          <DateField
            aria-label="From date"
            compact
            clearable
            placeholder="Any day"
            className="h-10 w-44"
            max={filters.to || undefined}
            value={filters.from}
            onChange={(v) => onFilters({ ...filters, from: v })}
          />
        </div>
        <div className="flex flex-col gap-1 text-sm font-medium">
          <span aria-hidden>To</span>
          <DateField
            aria-label="To date"
            compact
            clearable
            placeholder="Any day"
            className="h-10 w-44"
            min={filters.from || undefined}
            value={filters.to}
            onChange={(v) => onFilters({ ...filters, to: v })}
          />
        </div>
      </FilterBar>
      <DataTable
        columns={cols}
        rows={entries}
        rowKey={(e) => e.id}
        state={state}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        empty="No entries."
        caption="Activity log"
      />
    </div>
  );
}
