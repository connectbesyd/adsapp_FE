'use client';

import {
  PLAN_CODES,
  PLAN_LEVEL_NAMES,
  type AdminRole,
  type AdminShopDetail,
  type AdminShopSummary,
  type Category,
  type PlanCode,
  type ShopStatus,
} from '@adsapp/shared';
import {
  Badge,
  Card,
  CardHeader,
  CategoryIcon,
  Checkbox,
  EmptyState,
  Img,
  KeyValue,
  SearchInput,
  SearchSelect,
  Select,
} from '@adsapp/ui';
import { LayoutGrid, MapPin } from 'lucide-react';
import Link from 'next/link';
import { type Column, DataTable, FilterBar } from '@/components/data-table';
import { LoadMore } from '@/components/load-more';
import { PageHeader } from '@/components/page-header';
import { PlanBadge, ShopStatusBadge, SubscriptionBadge } from '@/components/status';
import { When } from '@/components/when';
import { env } from '@/lib/env';
import { ago, date, dateTime, phone, rupees, time } from '@/lib/format';
import { ShopActions, type ShopMove } from './shop-actions';

const mapLink = (s: { location: { lat: number; lng: number } | null }) =>
  s.location
    ? `https://www.google.com/maps/search/?api=1&query=${s.location.lat},${s.location.lng}`
    : null;

/**
 * Support sees masked contacts (rule 13). The server masks them, so they are
 * shown as sent: masking "+91 98•••••210" again garbled it. `phone()` formats
 * a full number and leaves a masked one as it is.
 */
function contact(s: AdminShopSummary) {
  return phone(s.owner.phone) || s.owner.email;
}

function NewShopCard({
  shop,
  role,
  onMove,
}: {
  shop: AdminShopSummary;
  role: AdminRole;
  onMove: (s: AdminShopSummary, m: ShopMove, r: string) => Promise<void>;
}) {
  const map = mapLink(shop);
  return (
    <Card className="flex flex-col overflow-hidden sm:flex-row">
      {shop.signboardPhoto ? (
        <Img
          src={shop.signboardPhoto.url}
          alt={`Shop front of ${shop.name}`}
          className="aspect-[4/3] w-full object-cover sm:w-56"
        />
      ) : (
        <div className="bg-subtle text-muted flex aspect-[4/3] w-full items-center justify-center text-sm sm:w-56">
          No shop-front photo
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/shops/${shop.id}`} className="text-lg font-semibold hover:underline">
            {shop.name}
          </Link>
          <ShopStatusBadge status={shop.status} />
          <PlanBadge plan={shop.planCode} />
        </div>
        <p className="text-muted text-sm">
          {shop.category?.name ?? 'No category'} · {placeLine(shop)} · owner{' '}
          {shop.owner.name ?? '—'} ({contact(shop)})
        </p>
        <p className="text-sm">
          {shop.status === 'going_live' && shop.goLiveAt ? (
            <strong className="text-warning">Goes live at {time(shop.goLiveAt)}</strong>
          ) : shop.wentLiveAt ? (
            <>
              Live since <When>{ago(shop.wentLiveAt)}</When>
            </>
          ) : null}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
          {map && (
            <a
              href={map}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-ink inline-flex items-center gap-1 text-sm font-semibold hover:underline"
            >
              <MapPin className="size-4" aria-hidden /> Check the pin
            </a>
          )}
          <ShopActions
            role={role}
            status={shop.status}
            shopName={shop.name}
            onMove={(m, r) => onMove(shop, m, r)}
          />
        </div>
      </div>
    </Card>
  );
}

/** One list of new shops, 50 a page. */
export interface NewShopList {
  shops: AdminShopSummary[];
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
}

/** New shops (A-04): waiting to go live first, then live in the last 7 days. */
export function NewShopsView({
  waiting,
  recent,
  role,
  onMove,
}: {
  waiting: NewShopList;
  recent: NewShopList;
  role: AdminRole;
  onMove: (s: AdminShopSummary, m: ShopMove, r: string) => Promise<void>;
}) {
  // With more pages the count would be the loaded part only, so it gets a "+".
  const count = (l: NewShopList) => `${l.shops.length}${l.hasMore ? '+' : ''}`;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="New shops"
        subtitle="Spot-check shops before and after they go live. Shops go live 1 hour after publishing."
      />
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Waiting to go live ({count(waiting)})</h2>
        {waiting.shops.length === 0 ? (
          <Card>
            <EmptyState title="No shops waiting" />
          </Card>
        ) : (
          waiting.shops.map((s) => <NewShopCard key={s.id} shop={s} role={role} onMove={onMove} />)
        )}
        <LoadMore
          hasMore={waiting.hasMore}
          loading={waiting.loadingMore}
          onLoadMore={waiting.onLoadMore}
        />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Live in the last 7 days ({count(recent)})</h2>
        {recent.shops.length === 0 ? (
          <Card>
            <EmptyState title="No new shops this week" />
          </Card>
        ) : (
          recent.shops.map((s) => <NewShopCard key={s.id} shop={s} role={role} onMove={onMove} />)
        )}
        <LoadMore
          hasMore={recent.hasMore}
          loading={recent.loadingMore}
          onLoadMore={recent.onLoadMore}
        />
      </section>
    </div>
  );
}

export interface ShopFilters {
  q: string;
  status: '' | ShopStatus;
  plan: '' | PlanCode;
  /** A 6-digit pincode, or a district name. */
  place: string;
  /** 'true' = only shops whose pin looks wrong for their pincode. */
  pincodeSuspect: '' | 'true';
  categoryId: string;
}

/** Shops directory (A-05). */
export function ShopsView({
  shops,
  filters,
  onFilters,
  categories,
  state,
  hasMore,
  onLoadMore,
  onRetry,
}: {
  shops: AdminShopSummary[];
  filters: ShopFilters;
  onFilters: (f: ShopFilters) => void;
  categories: Pick<Category, 'id' | 'name' | 'slug' | 'icon'>[];
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  const columns: Column<AdminShopSummary>[] = [
    {
      key: 'name',
      header: 'Shop',
      cell: (s) => (
        <div className="flex flex-col">
          <span className="font-semibold">{s.name}</span>
          <span className="text-muted text-xs">
            {s.category?.name ?? '—'} · {placeLine(s)}
          </span>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Owner',
      cell: (s) => (
        <div className="flex flex-col">
          <span>{s.owner.name ?? '—'}</span>
          <span className="text-muted text-xs">{contact(s)}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (s) => (
        <div className="flex flex-col gap-1">
          <ShopStatusBadge status={s.status} />
          {s.statusReason && <span className="text-muted max-w-48 text-xs">{s.statusReason}</span>}
        </div>
      ),
    },
    { key: 'plan', header: 'Plan', cell: (s) => <PlanBadge plan={s.planCode} /> },
    {
      key: 'reports',
      header: 'Reports',
      align: 'right',
      cell: (s) => (s.openReports ? <Badge tone="danger">{s.openReports}</Badge> : '0'),
    },
    {
      key: 'followers',
      header: 'Followers',
      align: 'right',
      cell: (s) => s.followerCount.toLocaleString('en-IN'),
    },
    { key: 'created', header: 'Joined', cell: (s) => date(s.createdAt) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Shops" />
      <FilterBar>
        <SearchInput
          aria-label="Search shops"
          placeholder="Name, slug, owner phone or email, referral code"
          value={filters.q}
          onChange={(e) => onFilters({ ...filters, q: e.target.value })}
          className="h-10 w-80"
        />
        <Select
          aria-label="Status"
          className="h-10 w-40"
          value={filters.status}
          onChange={(e) =>
            onFilters({ ...filters, status: e.target.value as ShopFilters['status'] })
          }
        >
          <option value="">Any status</option>
          {['setting_up', 'going_live', 'live', 'paused', 'suspended'].map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Plan"
          className="h-10 w-36"
          value={filters.plan}
          onChange={(e) => onFilters({ ...filters, plan: e.target.value as ShopFilters['plan'] })}
        >
          <option value="">Any plan</option>
          {PLAN_CODES.map((p) => (
            <option key={p} value={p}>
              {PLAN_LEVEL_NAMES[p]}
            </option>
          ))}
        </Select>
        <SearchInput
          aria-label="Pincode or district"
          placeholder="Pincode or district (full name)"
          value={filters.place}
          onChange={(e) => onFilters({ ...filters, place: e.target.value })}
          className="h-10 w-56"
        />
        <Checkbox
          label="Pin looks wrong"
          checked={filters.pincodeSuspect === 'true'}
          onChange={(e) =>
            onFilters({ ...filters, pincodeSuspect: e.target.checked ? 'true' : '' })
          }
        />
        <SearchSelect
          aria-label="Category"
          variant="chip"
          className="h-10"
          value={filters.categoryId}
          onChange={(categoryId) => onFilters({ ...filters, categoryId })}
          searchPlaceholder="Find a category"
          options={[
            { value: '', label: 'Any category', icon: <LayoutGrid className="text-ink size-5" aria-hidden /> },
            ...categories.map((c) => ({
              value: c.id,
              label: c.name,
              icon: <CategoryIcon plain icon={c.icon} slug={c.slug} className="size-6" />,
            })),
          ]}
        />
      </FilterBar>
      <DataTable
        columns={columns}
        rows={shops}
        rowKey={(s) => s.id}
        rowHref={(s) => `/shops/${s.id}`}
        state={state}
        onRetry={onRetry}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        empty="No shops match these filters."
        caption="Shops"
      />
    </div>
  );
}

/** One shop (A-05): profile, counts, subscriptions; pause, suspend, restore. */
export function ShopDetailView({
  shop,
  role,
  onMove,
}: {
  shop: AdminShopDetail;
  role: AdminRole;
  onMove: (m: ShopMove, r: string) => Promise<void>;
}) {
  const map = mapLink(shop);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={shop.name}
        subtitle={`${shop.category?.name ?? '—'} · ${placeLine(shop)}`}
        back={{ href: '/shops', label: 'Back to shops' }}
        actions={
          <>
            <ShopStatusBadge status={shop.status} />
            <PlanBadge plan={shop.planCode} />
          </>
        }
      />
      {shop.statusReason && (
        <Card className="bg-danger-soft text-danger p-4">Reason: {shop.statusReason}</Card>
      )}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-3 text-sm">
          <a
            href={`${env.webUrl}/s/${shop.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-ink font-semibold hover:underline"
          >
            Open shop page
          </a>
          {map && (
            <a
              href={map}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-ink font-semibold hover:underline"
            >
              Map pin
            </a>
          )}
        </div>
        <ShopActions
          role={role}
          status={shop.status}
          shopName={shop.name}
          onMove={onMove}
          size="md"
        />
      </Card>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex flex-col gap-4 p-5">
          <CardHeader title="Profile" />
          <dl className="grid gap-4 sm:grid-cols-2">
            <KeyValue label="Owner">
              {shop.owner.name ?? '—'} · {contact(shop)}
            </KeyValue>
            <KeyValue label="WhatsApp">{phone(shop.whatsapp) || '—'}</KeyValue>
            <KeyValue label="Address">
              {[shop.addressLine, shop.landmark, shop.pincode].filter(Boolean).join(', ') || '—'}
            </KeyValue>
            <KeyValue label="Published">
              {shop.publishedAt ? dateTime(shop.publishedAt) : 'Not yet'}
            </KeyValue>
            <KeyValue label="Delivery">
              {shop.deliveryAddonUntil
                ? `Add-on until ${date(shop.deliveryAddonUntil)} · ${shop.deliveryEnabled ? 'on' : 'off'}`
                : 'No add-on'}
            </KeyValue>
            <KeyValue label="Followers">{shop.followerCount.toLocaleString('en-IN')}</KeyValue>
            <KeyValue label="Referral code">
              {shop.referralCode ? <span className="font-mono">{shop.referralCode}</span> : 'None'}
            </KeyValue>
          </dl>
          {shop.description && <p className="text-[15px]">{shop.description}</p>}
          {shop.photos.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {shop.photos.map((p) => (
                <Img
                  key={p.key}
                  src={p.url}
                  alt=""
                  className="aspect-[4/3] w-full rounded-[8px] object-cover"
                />
              ))}
            </div>
          )}
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="grid grid-cols-2 gap-3 p-5">
            {[
              ['Live offers', shop.counts.liveOffers],
              ['Items', shop.counts.items],
              ['Staff', shop.counts.staff],
              ['Orders (30 d)', shop.counts.ordersLast30Days],
              ['Redeemed (30 d)', shop.counts.redemptionsLast30Days],
              ['Reports', shop.counts.reportsTotal],
            ].map(([l, v]) => (
              <div key={l as string}>
                <p className="text-muted text-sm">{l}</p>
                <p className="text-xl font-semibold tabular-nums">{v}</p>
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-3 p-5">
            <CardHeader title="Subscriptions" />
            {shop.subscriptions.length === 0 ? (
              <p className="text-muted text-sm">None.</p>
            ) : (
              shop.subscriptions.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {s.packageName ??
                      (s.planCode ? `${PLAN_LEVEL_NAMES[s.planCode]} plan` : 'Package')}
                    {s.manual ? ' (given)' : ''} · {rupees(s.amount)}
                  </span>
                  <SubscriptionBadge status={s.status} />
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

/** Locality, district and pincode; flags a pin that looks wrong for its pincode. */
function placeLine(s: AdminShopSummary): string {
  if (!s.place) return 'No pincode';
  return `${s.place.name}, ${s.place.district} ${s.place.pincode}${s.pincodeSuspect ? ' (pin looks wrong)' : ''}`;
}
