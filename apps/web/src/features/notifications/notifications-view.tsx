'use client';

import { type AppNotification, type NotificationType } from '@adsapp/shared';
import { Button, Card, cn, EmptyState, ErrorState, Skeleton, Tabs } from '@adsapp/ui';
import { Bell, CalendarCheck, CalendarClock, Coins, Flag, Image, LifeBuoy, Package, PartyPopper, Store, TicketPercent, UserCheck, Video } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { ago } from '@/lib/format';

const ICONS: Record<NotificationType, typeof Bell> = {
  new_offer: TicketPercent,
  new_coupon: TicketPercent,
  order_update: Package,
  new_order: Package,
  shop_status: Store,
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
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Notifications"
        subtitle={unreadCount ? `${unreadCount} unread` : 'All caught up'}
        actions={unreadCount > 0 && <Button variant="soft" size="sm" onClick={onMarkAllRead}>Mark all read</Button>}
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
          <EmptyState icon={<Bell className="size-6" />} title="Nothing here yet" body="Follow shops to hear about their new offers and coupons." />
        </Card>
      ) : (
        <Card className="flex flex-col divide-y divide-line overflow-hidden">
          {notifications.map((n) => {
            const Icon = ICONS[n.type] ?? Bell;
            const body = (
              <>
                <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', n.read ? 'bg-canvas text-muted' : 'bg-primary-soft text-primary-ink')}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn('text-[15px]', n.read ? 'font-medium' : 'font-semibold')}>{n.title}</span>
                  <span className="text-sm text-muted">{n.body}</span>
                  <span className="text-xs text-muted" suppressHydrationWarning>{ago(n.createdAt)}</span>
                </span>
                {!n.read && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
              </>
            );
            const cls = cn('flex gap-3 px-4 py-3.5 text-left sm:px-[18px]', !n.read && 'bg-primary-soft/30', 'hover:bg-subtle');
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
            <button type="button" onClick={onLoadMore} className="h-12 font-semibold text-primary-ink hover:bg-subtle">
              Show older
            </button>
          )}
        </Card>
      )}
    </div>
  );
}
