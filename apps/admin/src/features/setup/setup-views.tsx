'use client';

import { errorMessage } from '@adsapp/api';
import {
  ACTIVITY_TARGETS,
  type ActivityLogEntry,
  type ActivityTarget,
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
  Button,
  CategoryIcon,
  ConfirmDialog,
  DateField,
  Field,
  Input,
  Notice,
  SearchSelect,
  Select,
  Sheet,
} from '@adsapp/ui';
import { ArrowUpDown, LinkIcon, Mail, Plus, Tag as TagLine, User, UserCog } from 'lucide-react';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { type Column, DataTable, RowActions } from '@/components/data-table';
import { FilterBar, FilterSelect } from '@/components/filters';
import { FormError } from '@/components/form-error';
import { Activity, IdCard, Tag } from '@/components/icons';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge, words } from '@/components/status';
import { SuggestBox } from '@/components/suggest-box';
import { RowTitle } from '@/components/tiles';
import { applyServerError } from '@/lib/forms';
import { dateTime } from '@/lib/format';
import { ROLE_LABEL } from '@/lib/roles';
import { suggestActions } from './activity-actions';

// ─── Categories (A-10) ─────────────────────────────────────────────

/**
 * Icon names the web app draws (packages/ui/src/category-icon.tsx).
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
    {
      key: 'n',
      header: 'Category',
      cell: (c) => (
        <span className="flex min-w-0 items-center gap-3">
          <CategoryIcon icon={c.icon} slug={c.slug} className="size-11" />
          <span className="flex min-w-0 flex-col">
            <span className="text-[15px] leading-5 font-bold break-words">{c.name}</span>
            <span className="text-muted text-xs break-all">{c.slug}</span>
          </span>
        </span>
      ),
    },
    { key: 'o', header: 'Order', align: 'right', cell: (c) => c.sortOrder },
    { key: 's', header: 'Shops', align: 'right', cell: (c) => c.shopCount.toLocaleString('en-IN') },
    {
      key: 'st',
      header: 'Status',
      phone: 'aside',
      cell: (c) => (
        <StatusBadge tone={c.isActive ? 'success' : 'warning'}>
          {c.isActive ? 'Active' : 'Suspended'}
        </StatusBadge>
      ),
    },
    {
      key: 'x',
      header: '',
      phone: 'full',
      cell: (c) =>
        editable ? (
          <RowActions>
            <Button size="sm" variant="outline" onClick={() => setEditing(c)}>
              Edit
            </Button>
            {c.isActive ? (
              <Button size="sm" variant="danger-soft" onClick={() => setSuspending(c)}>
                Suspend
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => void run(onSetActive(c, true))}>
                Restore
              </Button>
            )}
          </RowActions>
        ) : null,
    },
  ];
  const nextOrder = categories.reduce((m, c) => Math.max(m, c.sortOrder + 1), 0);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Categories"
        subtitle="Shops can be anywhere in India. Places are pincodes with live shops; the server builds them every hour."
        actions={
          editable && (
            <Button leftIcon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
              Add category
            </Button>
          )
        }
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <DataTable
        columns={catCols}
        rows={categories}
        rowKey={(c) => c.id}
        empty="No categories yet."
        emptyIcon={<Tag className="size-6" />}
        caption="Categories"
      />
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
        {(p) => <Input icon={<TagLine />} {...p} maxLength={60} {...form.register('name')} />}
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
      <Field label="Picture" optional error={errors.icon?.message}>
        {(p) => (
          <Controller
            control={form.control}
            name="icon"
            render={({ field }) => (
              <SearchSelect
                {...p}
                value={field.value ?? 'store'}
                // The shop front is the default: kept as "no icon".
                onChange={(v) => field.onChange(v === 'store' ? null : v)}
                onBlur={field.onBlur}
                searchPlaceholder="Find a picture"
                options={icons.map((i) => ({
                  value: i.value,
                  label: i.label,
                  icon: <CategoryIcon plain icon={i.value} slug={i.value} className="size-6" />,
                }))}
              />
            )}
          />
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
      cell: (a) => <RowTitle name={a.name ?? a.email ?? '—'} sub={a.name ? a.email : undefined} />,
    },
    { key: 'r', header: 'Role', cell: (a) => ROLE_LABEL[a.role] },
    {
      key: 's',
      header: 'Status',
      phone: 'aside',
      cell: (a) => (
        <StatusBadge
          tone={a.status === 'active' ? 'success' : a.status === 'invited' ? 'warning' : 'neutral'}
        >
          {words(a.status)}
        </StatusBadge>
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
      phone: 'full',
      cell: (a) => (
        <RowActions>
          {a.status !== 'disabled' && (
            <Button size="sm" variant="outline" onClick={() => void run(onResend(a))}>
              {a.status === 'invited' ? 'Resend link' : 'Reset password'}
            </Button>
          )}
          {a.status === 'disabled' ? (
            <Button size="sm" variant="outline" onClick={() => void run(onEnable(a))}>
              Enable
            </Button>
          ) : (
            <Button size="sm" variant="danger-soft" onClick={() => setDisabling(a)}>
              Disable
            </Button>
          )}
        </RowActions>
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
            <Button leftIcon={<Plus className="size-4" />} onClick={() => setInviting(true)}>
              Invite
            </Button>
          )
        }
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <DataTable
        columns={cols}
        rows={data.accounts}
        rowKey={(a) => a.id}
        empty="No accounts you can manage."
        emptyIcon={<IdCard className="size-6" />}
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
  targetType: '' | ActivityTarget;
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
  onRetry,
}: {
  entries: ActivityLogEntry[];
  filters: ActivityFilters;
  onFilters: (f: ActivityFilters) => void;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  const cols: Column<ActivityLogEntry>[] = [
    {
      key: 'w',
      header: 'Who',
      cell: (e) =>
        e.actor ? (
          <RowTitle
            name={e.actor.name ?? e.actor.email ?? '—'}
            sub={`${words(e.actor.role)}${e.ip ? ` · ${e.ip}` : ''}`}
          />
        ) : (
          <RowTitle name="System" sub="Automatic" />
        ),
    },
    {
      key: 't',
      header: 'When',
      cell: (e) => <span className="whitespace-nowrap">{dateTime(e.createdAt)}</span>,
    },
    {
      key: 'a',
      header: 'Action',
      cell: (e) => (
        <code className="bg-primary-soft text-primary-ink inline-block rounded-[10px] px-2.5 py-1 text-xs font-semibold break-all">
          {e.action}
        </code>
      ),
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
      phone: 'full',
      cell: (e) => (
        <span className="text-muted bg-subtle block rounded-[10px] px-3 py-2 font-mono text-xs break-all @4xl:max-w-80 @7xl:max-w-xl">
          {JSON.stringify(e.before) ?? '—'} →{' '}
          <span className="text-ink">{JSON.stringify(e.after) ?? '—'}</span>
        </span>
      ),
    },
  ];
  const actions = suggestActions(filters.action);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Activity log"
        subtitle="Every admin action, kept for a year."
        below={
          <FilterBar
            search={
              <SuggestBox
                aria-label="Action starts with"
                placeholder="Action, e.g. shop. or admin.invite"
                maxLength={80}
                value={filters.action}
                onChange={(action) => onFilters({ ...filters, action })}
                items={actions}
                onPick={(a) => onFilters({ ...filters, action: a.key })}
                // "suspend" starts no action, so the log would be empty: Enter takes the first suggestion.
                onEnter={() => {
                  const typed = filters.action.trim();
                  const first = actions[0];
                  if (typed && first && !actions.some((a) => a.key.startsWith(typed))) onFilters({ ...filters, action: first.key });
                }}
              />
            }
          >
            <FilterSelect
              label="Target type"
              any="Any target"
              value={filters.targetType}
              onChange={(targetType) => onFilters({ ...filters, targetType })}
              searchPlaceholder="Find a target"
              options={ACTIVITY_TARGETS.map((value) => ({ value, label: words(value) }))}
            />
            <DateField
              aria-label="From date"
              compact
              clearable
              placeholder="From any day"
              className="h-10 w-44 shrink-0"
              max={filters.to || undefined}
              value={filters.from}
              onChange={(v) => onFilters({ ...filters, from: v })}
            />
            <DateField
              aria-label="To date"
              compact
              clearable
              placeholder="To any day"
              className="h-10 w-44 shrink-0"
              min={filters.from || undefined}
              value={filters.to}
              onChange={(v) => onFilters({ ...filters, to: v })}
            />
          </FilterBar>
        }
      />
      <DataTable
        columns={cols}
        rows={entries}
        rowKey={(e) => e.id}
        state={state}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        onRetry={onRetry}
        empty="No entries."
        emptyIcon={<Activity className="size-6" />}
        caption="Activity log"
      />
    </div>
  );
}
