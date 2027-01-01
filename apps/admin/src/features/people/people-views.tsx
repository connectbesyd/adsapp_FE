'use client';

import {
  ticketRef,
  type AdminAppointment,
  type AdminRole,
  type AdminTicketSummary,
  type AdminUserDetail,
  type AdminUserSummary,
  type LookupResult,
  type TicketStatus,
} from '@adsapp/shared';
import { Avatar, Badge, type BadgeTone, Button, Card, CardHeader, EmptyState, SearchInput } from '@adsapp/ui';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, type ReactNode, useState } from 'react';
import { type Column, DataTable } from '@/components/data-table';
import { FilterBar, FilterSelect } from '@/components/filters';
import { CalendarCheck, Flag, Heart, LifeBuoy, Magnifier, ShoppingBag, TicketPercent, Users } from '@/components/icons';
import { ListSearchBox, SearchNote } from '@/components/list-search';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge, words } from '@/components/status';
import { ClosestNote, SuggestBox, suggestRows } from '@/components/suggest-box';
import { IconTile, RowTitle, StatTile } from '@/components/tiles';
import { canLosePhone, LostPhoneButton } from './lost-phone-sheet';
import { TICKET_TONE } from './ticket-view';
import { When } from '@/components/when';
import { ago, date, dateTime, phone, rupees, time } from '@/lib/format';
import { type ListSearch, nothingFound } from '@/lib/list-search';

const USER_STATUS: Record<AdminUserSummary['status'], BadgeTone> = {
  active: 'success',
  blocked: 'danger',
  deleted: 'neutral',
};
const canAct = (role: AdminRole) => role !== 'support';

export interface UserFilters {
  q: string;
  role: '' | 'user' | 'owner' | 'staff';
  status: '' | 'active' | 'blocked' | 'deleted';
}

/** Users (A-12). Support sees masked contacts — the API sends them masked. */
export function UsersView({
  users,
  filters,
  onFilters,
  searching,
  closestTo,
  state,
  hasMore,
  onLoadMore,
  onRetry,
}: {
  users: AdminUserSummary[];
  filters: UserFilters;
  onFilters: (f: UserFilters) => void;
  /** `users` are still those of the search before. */
  searching: boolean;
  /** Set when nothing matched this search and `users` are the closest names. */
  closestTo: string | null;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  const router = useRouter();
  const columns: Column<AdminUserSummary>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (u) => <RowTitle name={u.name ?? 'No name'} sub={`Joined ${date(u.createdAt)}`} />,
    },
    {
      key: 'contact',
      header: 'Contact',
      className: '@4xl:whitespace-nowrap',
      cell: (u) => (
        <div className="flex flex-col">
          <span>{phone(u.phone) || u.email || '—'}</span>
          {u.phone && u.email && <span className="text-muted text-xs">{u.email}</span>}
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      cell: (u) => (
        <span className="capitalize">
          {u.role}
          {u.shop ? ` · ${u.shop.name}` : ''}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      phone: 'aside',
      cell: (u) => (
        <div className="flex gap-1 @max-4xl:flex-col @max-4xl:items-end">
          <StatusBadge tone={USER_STATUS[u.status]}>{words(u.status)}</StatusBadge>
          {!u.canReport && <Badge tone="warning">No reports</Badge>}
        </div>
      ),
    },
    {
      key: 'last',
      header: 'Last login',
      className: '@4xl:whitespace-nowrap',
      cell: (u) => (u.lastLoginAt ? <When>{ago(u.lastLoginAt)}</When> : '—'),
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Users"
        subtitle="Customers, shop owners and staff logins."
        below={
          <FilterBar
            search={
              <SuggestBox
                aria-label="Search users"
                placeholder="Name, phone or email"
                maxLength={100}
                value={filters.q}
                onChange={(q) => onFilters({ ...filters, q })}
                loading={searching && filters.q.trim() !== ''}
                items={suggestRows(users, filters.q, !searching, (u) => u.name ?? '').map((u) => ({
                  key: u.id,
                  label: u.name ?? 'No name',
                  sub: [phone(u.phone) || u.email, u.shop?.name].filter(Boolean).join(' · '),
                  icon: <Avatar name={u.name ?? 'No name'} size="sm" />,
                  aside: words(u.role),
                  group: closestTo && !searching ? 'Did you mean' : 'Open a user',
                }))}
                onPick={(u) => router.push(`/users/${u.key}`)}
              />
            }
          >
            <FilterSelect
              label="Role"
              any="Any role"
              value={filters.role}
              onChange={(role) => onFilters({ ...filters, role })}
              options={[
                { value: 'user', label: 'Customers' },
                { value: 'owner', label: 'Owners' },
                { value: 'staff', label: 'Staff' },
              ]}
            />
            <FilterSelect
              label="Status"
              any="Any status"
              value={filters.status}
              onChange={(status) => onFilters({ ...filters, status })}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'blocked', label: 'Blocked' },
                { value: 'deleted', label: 'Deleted' },
              ]}
            />
          </FilterBar>
        }
      />
      <ClosestNote q={closestTo} />
      <DataTable
        columns={columns}
        rows={users}
        rowKey={(u) => u.id}
        rowHref={(u) => `/users/${u.id}`}
        state={state}
        onRetry={onRetry}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        empty="No users match."
        emptyIcon={<Users className="size-6" />}
        caption="Users"
      />
    </div>
  );
}

type UserAction = 'block' | 'unblock' | 'delete' | 'allow-reports' | 'stop-reports';

export function UserDetailView({
  user,
  role,
  onAction,
}: {
  user: AdminUserDetail;
  role: AdminRole;
  onAction: (a: UserAction, reason: string) => Promise<void>;
}) {
  const [acting, setActing] = useState<UserAction | null>(null);
  const titles: Record<UserAction, string> = {
    block: 'Block this user?',
    unblock: 'Unblock this user?',
    delete: 'Delete this account on request?',
    'allow-reports': 'Give back the report option?',
    'stop-reports': 'Take away the report option?',
  };
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={user.name ?? 'User'}
        subtitle={`Joined ${date(user.createdAt)}`}
        back={{ href: '/users', label: 'Back to users' }}
      />
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={user.name ?? 'User'} size="md" className="size-16 text-xl" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="flex flex-wrap items-center gap-2">
              <span className="text-[17px] font-bold break-words">{user.name ?? 'No name'}</span>
              <StatusBadge tone={USER_STATUS[user.status]}>{words(user.status)}</StatusBadge>
              <Badge tone="primary">{words(user.role)}</Badge>
              {!user.canReport && <Badge tone="warning">No reports</Badge>}
            </p>
            <p className="text-muted text-sm break-words">
              {[phone(user.phone), user.email].filter(Boolean).join(' · ') || 'No phone or email'}
            </p>
            {user.shop && (
              <Link href={`/shops/${user.shop.id}`} className="text-primary-ink w-fit text-sm font-semibold hover:underline">
                {user.shop.name}
              </Link>
            )}
          </div>
        </div>
        {(canLosePhone(user) || (canAct(role) && user.status !== 'deleted')) && (
          <div className="border-line flex flex-wrap gap-2 border-t pt-4">
            {/* Support too: they hear from the person first. */}
            {canLosePhone(user) && <LostPhoneButton user={user} role={role} />}
            {canAct(role) && (
              <>
                {user.status === 'active' ? (
                  <Button size="sm" variant="danger-soft" onClick={() => setActing('block')}>
                    Block
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => setActing('unblock')}>
                    Unblock
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActing(user.canReport ? 'stop-reports' : 'allow-reports')}
                >
                  {user.canReport ? 'Take away report option' : 'Give back report option'}
                </Button>
                <Button size="sm" variant="danger-soft" onClick={() => setActing('delete')}>
                  Delete on request
                </Button>
              </>
            )}
          </div>
        )}
      </Card>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Orders" value={user.counts.orders} icon={ShoppingBag} />
        <StatTile label="Coupons" value={user.counts.coupons} icon={TicketPercent} />
        <StatTile label="Follows" value={user.counts.follows} icon={Heart} />
        <StatTile label="Reports filed" value={user.counts.reports} icon={Flag} />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <RecentCard title="Recent orders" empty="No orders yet.">
          {user.recentOrders.map((o) => (
            <RecentRow
              key={o.id}
              icon={<IconTile icon={ShoppingBag} />}
              title={`#${o.number} · ${o.shopName}`}
              sub={words(o.status)}
              end={<span className="font-semibold tabular-nums">{rupees(o.total)}</span>}
            />
          ))}
        </RecentCard>
        <RecentCard title="Recent coupons" empty="No coupons yet.">
          {user.recentCoupons.map((c) => (
            <RecentRow
              key={c.claimId}
              icon={<IconTile icon={TicketPercent} className="bg-accent-soft text-accent-ink" />}
              title={c.offerTitle}
              sub={
                <>
                  <span className="font-mono">{c.code}</span> · {c.shopName}
                </>
              }
              end={<Badge tone={COUPON_TONE[c.status] ?? 'primary'}>{words(c.status)}</Badge>}
            />
          ))}
        </RecentCard>
      </div>
      {user.follows.length > 0 && (
        <Card className="flex flex-col gap-3 p-4 sm:p-5">
          <CardHeader title="Follows" />
          <div className="flex flex-wrap gap-2">
            {user.follows.map((f) => (
              <Link
                key={f.shopId}
                href={`/shops/${f.shopId}`}
                className="bg-canvas hover:bg-canvas-hover rounded-full px-3 py-1.5 text-sm font-medium transition-colors"
              >
                {f.name}
              </Link>
            ))}
          </div>
        </Card>
      )}
      <ReasonDialog
        open={acting !== null}
        onClose={() => setActing(null)}
        title={acting ? titles[acting] : ''}
        body={
          acting === 'delete'
            ? `Personal data is removed (DPDP Act). Shops keep anonymous counts. This cannot be undone.${user.shop ? ` ${user.shop.name} has to be closed for good first, on the shop’s page.` : ''}`
            : undefined
        }
        confirmLabel="Confirm"
        tone={acting === 'unblock' || acting === 'allow-reports' ? 'primary' : 'danger'}
        onConfirm={(r) => onAction(acting!, r)}
      />
    </div>
  );
}

const COUPON_TONE: Record<string, BadgeTone> = { redeemed: 'success', expired: 'neutral' };

function RecentCard({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-5">
      <CardHeader title={title} />
      {children.length === 0 ? (
        <p className="text-muted text-sm">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-3.5">{children}</ul>
      )}
    </Card>
  );
}

function RecentRow({ icon, title, sub, end }: { icon: ReactNode; title: ReactNode; sub: ReactNode; end: ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-sm">
      {icon}
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words">{title}</p>
        <p className="text-muted text-xs break-words">{sub}</p>
      </div>
      <div className="shrink-0">{end}</div>
    </li>
  );
}

/** Look-up (A-13): an order number (#10234), a coupon code, a phone, an email or an id. A phone or email also finds bookings. */
export function LookupView({
  q,
  onSearch,
  result,
  state,
}: {
  q: string;
  onSearch: (q: string) => void;
  result: LookupResult | null;
  state: 'idle' | 'loading' | 'error' | 'ready';
}) {
  const [value, setValue] = useState(q);
  // A new search from the header's box shows in this one too.
  const [shownFor, setShownFor] = useState(q);
  if (q !== shownFor) {
    setShownFor(q);
    setValue(q);
  }
  const bookings = result?.appointments ?? [];
  const empty = result && result.orders.length + result.coupons.length + result.users.length + bookings.length === 0;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Look-up"
        subtitle="Order number, coupon code, phone, email or id. For a booking, use the phone it was made with."
        below={
          <form
            role="search"
            className="flex max-w-xl gap-2"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              if (value.trim()) onSearch(value.trim());
            }}
          >
            <SearchInput
              aria-label="Search"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onClear={() => setValue('')}
              placeholder="e.g. #10234 or K7MX4PQR"
              className="min-w-0 flex-1"
              maxLength={64}
            />
            <Button type="submit" leftIcon={<Search className="size-4" />} loading={state === 'loading'}>
              Find
            </Button>
          </form>
        }
      />
      {state === 'idle' && (
        <Card>
          <EmptyState
            icon={<Magnifier className="size-6" />}
            title="Find an order, booking, coupon or person"
            body="Type what the customer or shop gave you. One search checks all of them."
          />
        </Card>
      )}
      {state === 'error' && (
        <Card>
          <EmptyState icon={<Magnifier className="size-6" />} title="The search failed" body="Try again." />
        </Card>
      )}
      {empty && (
        <Card>
          <EmptyState
            icon={<Magnifier className="size-6" />}
            title="Nothing found"
            body="Check the number or code and try again."
          />
        </Card>
      )}
      {result?.orders.map((o) => (
        <Card key={o.id} className="flex flex-col gap-4 p-4 sm:p-5">
          <ResultHead
            icon={<IconTile icon={ShoppingBag} />}
            title={`Order #${o.number}`}
            sub={dateTime(o.createdAt)}
            end={<Badge tone="primary">{words(o.status)}</Badge>}
          />
          <div className="flex flex-col gap-1 text-sm">
            <p>
              <Link href={`/shops/${o.shop.id}`} className="font-semibold hover:underline">
                {o.shop.name}
              </Link>
              <span className="text-muted">
                {' '}
                · {o.customer.name ?? '—'} {phone(o.customer.phone)}
                {o.area ? ` · ${o.area}` : ''}
              </span>
            </p>
            <p>
              {o.items
                .map(
                  (i) => `${i.quantity} × ${i.name}${i.variantLabel ? ` ${i.variantLabel}` : ''}`,
                )
                .join(', ')}{' '}
              · total <strong className="tabular-nums">{rupees(o.total)}</strong>
              {o.couponCode && (
                <span className="text-muted">
                  {' '}
                  after {rupees(o.discount)} off with coupon{' '}
                  <span className="font-mono">{o.couponCode}</span>
                </span>
              )}
            </p>
          </div>
          <ol className="flex flex-wrap gap-2 text-xs font-medium">
            {o.timeline.map((t) => (
              <li key={t.status + t.at} className="bg-canvas rounded-full px-3 py-1.5">
                {words(t.status)} · {dateTime(t.at)}
                {t.reason ? ` · “${t.reason}”` : ''}
              </li>
            ))}
          </ol>
        </Card>
      ))}
      {bookings.map((b) => (
        <BookingCard key={b.id} b={b} />
      ))}
      {result?.coupons.map((c) => (
        <Card key={c.claimId} className="flex flex-col gap-3 p-4 text-sm sm:p-5">
          <ResultHead
            icon={<IconTile icon={TicketPercent} className="bg-accent-soft text-accent-ink" />}
            title={<span className="font-mono">{c.code}</span>}
            sub={`${c.offer.title} · ${c.shop.name}`}
            end={<Badge tone={COUPON_TONE[c.status] ?? 'primary'}>{words(c.status)}</Badge>}
          />
          <p className="text-muted">
            Claimed {dateTime(c.claimedAt)} by {c.customer.name ?? '—'} · expires{' '}
            {date(c.expiresAt)}
            {c.redeemedAt
              ? c.orderNumber
                ? ` · used ${dateTime(c.redeemedAt)} on online order #${c.orderNumber}`
                : ` · redeemed ${dateTime(c.redeemedAt)} by ${c.redeemedBy ?? '—'}`
              : ''}
          </p>
        </Card>
      ))}
      {result?.users.map((u) => (
        <Card key={u.id} className="hover:bg-subtle relative p-4 transition-colors sm:p-5">
          <ResultHead
            icon={<Avatar name={u.name ?? 'User'} size="sm" />}
            title={
              <Link href={`/users/${u.id}`} className="after:rounded-card after:absolute after:inset-0">
                {u.name ?? 'User'}
              </Link>
            }
            sub={phone(u.phone) || u.email}
            end={<Badge tone="neutral">{words(u.role)}</Badge>}
          />
        </Card>
      ))}
    </div>
  );
}

const BOOKING_TONE: Record<AdminAppointment['status'], BadgeTone> = { pending: 'warning', confirmed: 'primary', completed: 'success', rejected: 'danger', cancelled: 'neutral', no_show: 'danger' };

/** A booked token (U-35): when to come, where, and why it was cancelled. What the customer wrote for the shop isn't shown. */
function BookingCard({ b }: { b: AdminAppointment }) {
  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-5">
      <ResultHead
        icon={<IconTile icon={CalendarCheck} />}
        title={`Token ${b.token}`}
        sub={`${date(b.windowFrom)}, ${time(b.windowFrom)} – ${time(b.windowTo)}`}
        end={<Badge tone={BOOKING_TONE[b.status]}>{words(b.status)}</Badge>}
      />
      <div className="flex flex-col gap-1 text-sm">
        <p>
          <Link href={`/shops/${b.shop.id}`} className="font-semibold hover:underline">
            {b.shop.name}
          </Link>
          <span className="text-muted"> · {b.queue}</span>
        </p>
        <p className="text-muted">
          For{' '}
          {b.customer.id ? (
            <Link href={`/users/${b.customer.id}`} className="text-ink font-semibold hover:underline">
              {b.customer.name}
            </Link>
          ) : (
            <span className="text-ink font-semibold">{b.customer.name}</span>
          )}{' '}
          {phone(b.customer.phone)} · {b.walkIn ? 'added by the shop' : 'booked'} {dateTime(b.createdAt)}
        </p>
        {b.statusReason && (
          <p className="text-muted">
            {b.cancelledBy ? `Cancelled by the ${b.cancelledBy === 'system' ? 'app' : b.cancelledBy}` : words(b.status)}: “{b.statusReason}”
          </p>
        )}
      </div>
    </Card>
  );
}

function ResultHead({ icon, title, sub, end }: { icon: ReactNode; title: ReactNode; sub: ReactNode; end: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      {icon}
      <div className="min-w-0 flex-1">
        <h2 className="text-[17px] leading-6 font-bold break-words">{title}</h2>
        <p className="text-muted text-sm break-words">{sub}</p>
      </div>
      {end}
    </div>
  );
}

/** Tickets (A-14). */
export function AdminTicketsView({
  tickets,
  status,
  onStatus,
  assigned,
  onAssigned,
  search,
  state,
  hasMore,
  loadingMore,
  onLoadMore,
  onRetry,
}: {
  tickets: AdminTicketSummary[];
  status: '' | TicketStatus;
  onStatus: (s: '' | TicketStatus) => void;
  assigned: '' | 'me' | 'unassigned';
  onAssigned: (a: '' | 'me' | 'unassigned') => void;
  search: ListSearch;
  state: 'loading' | 'error' | 'ready';
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onRetry?: () => void;
}) {
  const router = useRouter();
  const none = nothingFound(search, 'No tickets.', status || assigned ? 'Only tickets with the chosen filters were searched.' : undefined);
  const columns: Column<AdminTicketSummary>[] = [
    {
      key: 's',
      header: 'Subject',
      cell: (t) => (
        <RowTitle
          name={t.subject}
          initials={t.createdBy.name ?? '?'}
          sub={`${t.createdBy.name ?? '—'} (${t.createdBy.role})${t.shop ? ` · ${t.shop.name}` : ''}`}
        />
      ),
    },
    {
      key: 'n',
      header: 'Ticket ID',
      cell: (t) => (
        <span className="font-mono text-xs font-semibold whitespace-nowrap">
          {ticketRef(t.number)}
        </span>
      ),
    },
    {
      key: 'st',
      header: 'Status',
      phone: 'aside',
      cell: (t) => <StatusBadge tone={TICKET_TONE[t.status]}>{words(t.status)}</StatusBadge>,
    },
    {
      key: 'a',
      header: 'Assigned',
      cell: (t) => t.assignedTo?.name ?? <span className="text-muted">Nobody</span>,
    },
    { key: 'u', header: 'Updated', className: '@4xl:whitespace-nowrap', cell: (t) => <When>{ago(t.updatedAt)}</When> },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Support tickets"
        below={
          <FilterBar
            search={
              <ListSearchBox
                search={search}
                label="Search tickets"
                placeholder="Subject, ticket ID, person or shop"
                heading="Open a ticket"
                rows={tickets}
                item={(t) => ({
                  key: t.id,
                  label: t.subject,
                  sub: [ticketRef(t.number), t.createdBy.name, t.shop?.name].filter(Boolean).join(' · '),
                  icon: <Avatar name={t.createdBy.name ?? '?'} size="sm" />,
                })}
                onPick={(t) => router.push(`/tickets/${t.key}`)}
              />
            }
          >
            <FilterSelect
              label="Status"
              any="Any status"
              value={status}
              onChange={onStatus}
              options={[
                { value: 'open', label: 'Open' },
                { value: 'in_progress', label: 'In progress' },
                { value: 'resolved', label: 'Resolved' },
              ]}
            />
            <FilterSelect
              label="Assigned"
              any="Anyone"
              value={assigned}
              onChange={onAssigned}
              options={[
                { value: 'me', label: 'Assigned to me' },
                { value: 'unassigned', label: 'Unassigned' },
              ]}
            />
          </FilterBar>
        }
      />
      <SearchNote search={search} />
      <DataTable
        columns={columns}
        rows={tickets}
        rowKey={(t) => t.id}
        rowHref={(t) => `/tickets/${t.id}`}
        state={state}
        onRetry={onRetry}
        hasMore={hasMore}
        loadingMore={loadingMore}
        onLoadMore={onLoadMore}
        empty={none.title}
        emptyBody={none.body}
        emptyIcon={<LifeBuoy className="size-6" />}
        caption="Tickets"
      />
    </div>
  );
}
