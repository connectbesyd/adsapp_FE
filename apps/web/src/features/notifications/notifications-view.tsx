'use client';

import { type AppNotification, type NotificationType } from '@adsapp/shared';
import { Button, Card, cn, EmptyState, ErrorState, Skeleton, Tabs } from '@adsapp/ui';
import { Image, PartyPopper, UserCheck, Video } from 'lucide-react';
import { Bell, CalendarCheck, CalendarClock, Coins, Flag, LifeBuoy, Package, Store, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { ago } from '@/lib/format';

/** One icon per kind, shared with the header's drop-down. */
export const NOTIFICATION_ICONS: Record<NotificationType, typeof Bell> = {
  new_offer: TicketPercent,
  new_coupon: TicketPercent,
  order_update: Package,
  new_order: Package,
  shop_status: Store,
  shop_open: Store,
  shop_tokens: CalendarClock,
  report_outcome: Flag,
  ticket_reply: LifeBuoy,
  event_update: PartyPopper,
  new_appointment: CalendarClock,
  appointment_update: CalendarCheck,
  video_update: Video,
  creator_update: UserCheck,
  banner_update: Image,
  coins_update: Coins,
  system: Bell,
};

/** What the bell is for, while it is empty. */
export const NOTHING_YET = {
  customer: 'Follow shops to hear about their new offers and coupons.',
  shop: 'New orders, bookings and news about your shop show here.',
};

/** The bell (U-13): newest first, unread marked, tap opens the link. */
export function NotificationsView({
  notifications,
  unreadCount,
  unreadOnly,
  onUnreadOnlyChange,
  state,
  hasMore,
  onLoadMore,
  onOpen,
  onMarkAllRead,
  onRetry,
  shop,
}: {
  notifications: AppNotification[];
  unreadCount: number;
  unreadOnly: boolean;
  onUnreadOnlyChange: (v: boolean) => void;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  onLoadMore: () => void;
  onOpen: (n: AppNotification) => void;
  onMarkAllRead: () => void;
  onRetry: () => void;
  /** In the shop dashboard. */
  shop?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Notifications"
        subtitle={unreadCount ? `${unreadCount} unread` : 'All caught up'}
        actions={
          unreadCount > 0 && (
            <Button variant="soft" size="sm" onClick={onMarkAllRead}>
              Mark all read
            </Button>
          )
        }
      />
      <Card className="px-4 pt-1 sm:px-[18px]">
        <Tabs
          label="Show"
          className="border-none"
          value={unreadOnly ? 'unread' : 'all'}
          onChange={(v) => onUnreadOnlyChange(v === 'unread')}
          items={[
            { value: 'all', label: 'All' },
            { value: 'unread', label: 'Unread', count: unreadCount },
          ]}
        />
      </Card>
      {state === 'loading' ? (
        <Skeleton className="h-48" />
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : notifications.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Bell className="size-6" />}
            title="Nothing here yet"
            body={shop ? NOTHING_YET.shop : NOTHING_YET.customer}
          />
        </Card>
      ) : (
        <Card className="divide-line flex flex-col divide-y overflow-hidden">
          {notifications.map((n) => {
            const Icon = NOTIFICATION_ICONS[n.type] ?? Bell;
            const body = (
              <>
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-full',
                    n.read ? 'bg-canvas text-muted' : 'bg-primary-soft text-primary-ink',
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn('text-sm', n.read ? 'font-medium' : 'font-semibold')}>
                    {n.title}
                  </span>
                  <span className="text-muted text-sm">{n.body}</span>
                  <span className="text-muted text-xs" suppressHydrationWarning>
                    {ago(n.createdAt)}
                  </span>
                </span>
                {!n.read && (
                  <span
                    className="bg-primary mt-2 size-2.5 shrink-0 rounded-full"
                    aria-label="Unread"
                  />
                )}
              </>
            );
            const cls = cn(
              'flex gap-3 px-4 py-3.5 text-left sm:px-[18px]',
              !n.read && 'bg-primary-soft/30',
              'hover:bg-subtle',
            );
            return n.link ? (
              <Link key={n.id} href={n.link} onClick={() => onOpen(n)} className={cls}>
                {body}
              </Link>
            ) : (
              <button key={n.id} type="button" onClick={() => onOpen(n)} className={cls}>
                {body}
              </button>
            );
          })}
          {hasMore && (
            <button
              type="button"
              onClick={onLoadMore}
              className="text-primary-ink hover:bg-subtle h-12 font-semibold"
            >
              Show older
            </button>
          )}
        </Card>
      )}
    </div>
  );
}
