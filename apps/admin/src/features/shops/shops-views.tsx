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
import { Avatar, Badge, Card, CardHeader, CategoryIcon, cn, EmptyState, Img, Notice } from '@adsapp/ui';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode } from 'react';
import { type Column, DataTable } from '@/components/data-table';
import { FilterBar, FilterChip, FilterSelect } from '@/components/filters';
import {
  type AppIcon,
  BadgeCheck,
  Bike,
  CalendarCheck,
  CreditCard,
  Flag,
  Gift,
  Images,
  MapPin,
  MessageCircle,
  Package,
  ShoppingBag,
  Sparkles,
  Store,
  TicketPercent,
  UserRound,
  Users,
} from '@/components/icons';
import { LoadMore } from '@/components/load-more';
import { PageHeader, SectionBand } from '@/components/page-header';
import { PlaceBox, type PlacePick } from '@/components/place-box';
import { PlanBadge, SHOP_STATUS_OPTIONS, ShopStatusBadge, SubscriptionBadge } from '@/components/status';
import { ClosestNote, SuggestBox, suggestRows } from '@/components/suggest-box';
import { CardGrid, IconTile, InfoRow, RowTitle, StatTile } from '@/components/tiles';
import { When } from '@/components/when';
import { env } from '@/lib/env';
import { ago, date, dateTime, phone, rupees, time } from '@/lib/format';
import { CloseShopButton } from './close-shop-sheet';
import { EditShopButton } from './edit-shop-sheet';
import { ShopActions, type ShopMove } from './shop-actions';
import { ShopPosts } from './shop-posts';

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
          alt={`Cover photo of ${shop.name}`}
          className="aspect-[4/3] w-full shrink-0 object-cover sm:w-60"
        />
      ) : (
        <div className="bg-subtle text-muted flex aspect-[4/3] w-full shrink-0 flex-col items-center justify-center gap-1.5 text-sm font-medium max-sm:aspect-[3/1] sm:w-60">
          <Images className="size-7" aria-hidden />
          No photo
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/shops/${shop.id}`} className="text-[17px] leading-6 font-bold break-words hover:underline">
            {shop.name}
          </Link>
          <ShopStatusBadge shop={shop} />
          <PlanBadge plan={shop.planCode} />
        </div>
        <div className="text-muted flex flex-col gap-1.5 text-sm">
          <MetaLine icon={Store}>{shop.category?.name ?? 'No category'}</MetaLine>
          <MetaLine icon={MapPin} warn={shop.pincodeSuspect}>
            {placeLine(shop)}
          </MetaLine>
          <MetaLine icon={UserRound}>
            {shop.owner.name ?? '—'} · {contact(shop)}
          </MetaLine>
        </div>
        {shop.status === 'going_live' && shop.goLiveAt ? (
          <p className="text-warning text-sm font-bold">Goes live by itself at {time(shop.goLiveAt)}</p>
        ) : shop.wentLiveAt ? (
          <p className="text-success text-sm font-semibold">
            Live since <When>{ago(shop.wentLiveAt)}</When>
          </p>
        ) : null}
        <div className="border-line mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
          {map && <OutLink href={map}>Check the pin</OutLink>}
          <div className="ml-auto">
            <ShopActions
              role={role}
              status={shop.status}
              shopName={shop.name}
              onMove={(m, r) => onMove(shop, m, r)}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

function MetaLine({ icon: Icon, warn, children }: { icon: AppIcon; warn?: boolean; children: ReactNode }) {
  return (
    <p className={cn('flex min-w-0 items-start gap-2', warn && 'text-danger')}>
      <Icon className="mt-0.5 size-4" aria-hidden />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

/** A small grey button that opens another site in a new tab. */
function OutLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="bg-canvas hover:bg-canvas-hover inline-flex h-8 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold transition-colors pointer-coarse:h-11"
    >
      {children}
      <ExternalLink className="size-3.5" aria-hidden />
    </a>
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
        subtitle="Spot-check shops before and after they go live. A shop goes live by itself 1 hour after publishing, or at once when a manager approves it."
      />
      <section className="flex flex-col gap-3">
        <SectionBand>Waiting to go live ({count(waiting)})</SectionBand>
        {waiting.shops.length === 0 ? (
          <Card>
            <EmptyState icon={<Sparkles className="size-6" />} title="No shops waiting" body="A new shop shows here for up to an hour before it goes live." />
          </Card>
        ) : (
          <CardGrid className="items-stretch gap-3">
            {waiting.shops.map((s) => (
              <NewShopCard key={s.id} shop={s} role={role} onMove={onMove} />
            ))}
          </CardGrid>
        )}
        <LoadMore
          hasMore={waiting.hasMore}
          loading={waiting.loadingMore}
          onLoadMore={waiting.onLoadMore}
        />
      </section>
      <section className="flex flex-col gap-3">
        <SectionBand>Live in the last 7 days ({count(recent)})</SectionBand>
        {recent.shops.length === 0 ? (
          <Card>
            <EmptyState icon={<Store className="size-6" />} title="No new shops this week" />
          </Card>
        ) : (
          <CardGrid className="items-stretch gap-3">
            {recent.shops.map((s) => (
              <NewShopCard key={s.id} shop={s} role={role} onMove={onMove} />
            ))}
          </CardGrid>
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
  /** 'closed' = closed for good; those are not in 'suspended'. */
  status: '' | ShopStatus | 'closed';
  plan: '' | PlanCode;
  place: PlacePick | null;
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
  searching,
  closestTo,
  state,
  hasMore,
  onLoadMore,
  onRetry,
}: {
  shops: AdminShopSummary[];
  filters: ShopFilters;
  onFilters: (f: ShopFilters) => void;
  categories: Pick<Category, 'id' | 'name' | 'slug' | 'icon'>[];
  /** `shops` are still those of the search before. */
  searching: boolean;
  /** Set when nothing matched this search and `shops` are the closest names. */
  closestTo: string | null;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  const router = useRouter();
  const columns: Column<AdminShopSummary>[] = [
    {
      key: 'name',
      header: 'Shop',
      cell: (s) => (
        <RowTitle
          square
          name={s.name}
          src={s.signboardPhoto?.sizes.sm}
          sub={`${s.category?.name ?? '—'} · ${placeLine(s)}`}
        />
      ),
    },
    {
      key: 'owner',
      header: 'Owner',
      className: '@4xl:whitespace-nowrap',
      cell: (s) =>
        s.owner.name ? (
          <div className="flex flex-col">
            <span className="font-medium">{s.owner.name}</span>
            <span className="text-muted text-xs">{contact(s)}</span>
          </div>
        ) : (
          (contact(s) ?? '—')
        ),
    },
    {
      key: 'status',
      header: 'Status',
      phone: 'aside',
      cell: (s) => (
        <div className="flex flex-col items-start gap-1 @max-4xl:max-w-32 @max-4xl:items-end @max-4xl:text-right">
          <ShopStatusBadge shop={s} />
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
    { key: 'created', header: 'Joined', className: '@4xl:whitespace-nowrap', cell: (s) => date(s.createdAt) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Shops"
        below={
          <FilterBar
            search={
              <>
                <SuggestBox
                  aria-label="Search shops"
                  placeholder="Shop, owner phone, email or code"
                  maxLength={100}
                  value={filters.q}
                  onChange={(q) => onFilters({ ...filters, q })}
                  loading={searching && filters.q.trim() !== ''}
                  items={suggestRows(shops, filters.q, !searching, (s) => s.name).map((s) => ({
                    key: s.id,
                    label: s.name,
                    sub: placeLine(s),
                    icon: <Avatar name={s.name} src={s.signboardPhoto?.sizes.sm} size="sm" className="rounded-[10px]" />,
                    group: closestTo && !searching ? 'Did you mean' : 'Open a shop',
                  }))}
                  onPick={(s) => router.push(`/shops/${s.key}`)}
                />
                <PlaceBox value={filters.place} onChange={(place) => onFilters({ ...filters, place })} />
              </>
            }
          >
            <FilterSelect
              label="Status"
              any="Any status"
              value={filters.status}
              onChange={(status) => onFilters({ ...filters, status })}
              options={SHOP_STATUS_OPTIONS}
            />
            <FilterSelect
              label="Plan"
              any="Any plan"
              value={filters.plan}
              onChange={(plan) => onFilters({ ...filters, plan })}
              options={PLAN_CODES.map((value) => ({ value, label: PLAN_LEVEL_NAMES[value] }))}
            />
            <FilterSelect
              label="Category"
              any="Any category"
              value={filters.categoryId}
              onChange={(categoryId) => onFilters({ ...filters, categoryId })}
              searchPlaceholder="Find a category"
              options={categories.map((c) => ({
                value: c.id,
                label: c.name,
                icon: <CategoryIcon plain icon={c.icon} slug={c.slug} className="size-6" />,
              }))}
            />
            <FilterChip
              selected={filters.pincodeSuspect === 'true'}
              onChange={(on) => onFilters({ ...filters, pincodeSuspect: on ? 'true' : '' })}
            >
              Pin looks wrong
            </FilterChip>
          </FilterBar>
        }
      />
      <ClosestNote q={closestTo} />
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
        emptyIcon={<Store className="size-6" />}
        caption="Shops"
      />
    </div>
  );
}

/** One shop (A-05): profile, counts, subscriptions, its posts with their reports; edit details, approve while it waits to go live, pause, suspend, restore, close for good. */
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
            <ShopStatusBadge shop={shop} />
            <PlanBadge plan={shop.planCode} />
          </>
        }
      />
      {shop.closedAt ? (
        <Notice tone="info" title={`Closed for good on ${date(shop.closedAt)}`}>
          {shop.statusReason && `${shop.statusReason} · `}It can’t be opened or changed again. The owner can delete their account now.
        </Notice>
      ) : (
        shop.statusReason && <Notice tone="danger" title="Reason">{shop.statusReason}</Notice>
      )}
      <Card className="flex flex-wrap items-center gap-2 p-4">
        {!shop.closedAt && <OutLink href={`${env.webUrl}/s/${shop.slug}`}>Open shop page</OutLink>}
        {map && <OutLink href={map}>Map pin</OutLink>}
        {!shop.closedAt && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <EditShopButton shop={shop} role={role} />
            <ShopActions role={role} status={shop.status} shopName={shop.name} onMove={onMove} />
            <CloseShopButton shop={shop} role={role} />
          </div>
        )}
      </Card>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Live offers" value={shop.counts.liveOffers} icon={TicketPercent} />
        <StatTile label="Items" value={shop.counts.items} icon={Package} />
        <StatTile label="Staff" value={shop.counts.staff} icon={Users} />
        <StatTile label="Orders (30 d)" value={shop.counts.ordersLast30Days} icon={ShoppingBag} />
        <StatTile label="Redeemed (30 d)" value={shop.counts.redemptionsLast30Days} icon={BadgeCheck} />
        <StatTile
          label="Reports"
          value={shop.counts.reportsTotal}
          icon={Flag}
          tone={shop.openReports ? 'danger' : undefined}
          sub={shop.openReports ? `${shop.openReports} open` : undefined}
        />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="flex flex-col gap-5 p-4 sm:p-5">
            <CardHeader title="Profile" />
            {shop.description && <p className="text-[15px]">{shop.description}</p>}
            <dl className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
              <InfoRow icon={UserRound} label="Owner">
                <Link href={`/users/${shop.owner.id}`} className="text-primary-ink hover:underline">
                  {shop.owner.name ?? 'No name'}
                </Link>
                <span className="text-muted block font-normal">{contact(shop)}</span>
              </InfoRow>
              <InfoRow icon={MessageCircle} label="WhatsApp">
                {phone(shop.whatsapp) || '—'}
              </InfoRow>
              <InfoRow icon={MapPin} label="Address">
                {[shop.addressLine, shop.landmark, shop.pincode].filter(Boolean).join(', ') || '—'}
              </InfoRow>
              <InfoRow icon={CalendarCheck} label="Published">
                {shop.publishedAt ? dateTime(shop.publishedAt) : 'Not yet'}
              </InfoRow>
              <InfoRow icon={Bike} label="Delivery">
                {shop.deliveryAddonUntil
                  ? `Add-on until ${date(shop.deliveryAddonUntil)} · ${shop.deliveryEnabled ? 'on' : 'off'}`
                  : 'No add-on'}
              </InfoRow>
              <InfoRow icon={Users} label="Followers">
                {shop.followerCount.toLocaleString('en-IN')}
              </InfoRow>
              <InfoRow icon={Gift} label="Referral code">
                {shop.referralCode ? <span className="font-mono">{shop.referralCode}</span> : 'None'}
              </InfoRow>
            </dl>
          </Card>
          {shop.photos.length > 0 && (
            <Card className="flex flex-col gap-4 p-4 sm:p-5">
              <CardHeader title="Photos" />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {shop.photos.map((p) => (
                  <a key={p.key} href={p.url} target="_blank" rel="noopener noreferrer" aria-label="Open the photo">
                    <Img src={p.sizes.sm} alt="" className="aspect-[4/3] w-full rounded-[12px] object-cover" />
                  </a>
                ))}
              </div>
            </Card>
          )}
        </div>
        <Card className="flex flex-col gap-4 p-4 sm:p-5">
          <CardHeader title="Subscriptions" />
          {shop.subscriptions.length === 0 ? (
            <p className="text-muted text-sm">None.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {shop.subscriptions.map((s) => (
                <li key={s.id} className="flex items-center gap-3">
                  <IconTile icon={CreditCard} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold break-words">
                      {s.packageName ??
                        (s.planCode ? `${PLAN_LEVEL_NAMES[s.planCode]} plan` : 'Package')}
                      {s.manual ? ' (given)' : ''}
                    </p>
                    <p className="text-muted text-xs tabular-nums">{rupees(s.amount)}</p>
                  </div>
                  <SubscriptionBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <ShopPosts shop={shop} role={role} />
    </div>
  );
}

/** Locality, district and pincode; flags a pin that looks wrong for its pincode. */
function placeLine(s: AdminShopSummary): string {
  if (!s.place) return 'No pincode';
  return `${s.place.name}, ${s.place.district} ${s.place.pincode}${s.pincodeSuspect ? ' (pin looks wrong)' : ''}`;
}
