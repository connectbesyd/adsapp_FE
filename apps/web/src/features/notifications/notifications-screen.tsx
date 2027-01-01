'use client';

import { type ShopRole } from '@adsapp/shared';
import { useState } from 'react';
import { stateOf } from '@/components/require-user';
import { useMarkRead, useNotifications, useUnreadCount } from '@/queries/account';
import { NotificationsView } from './notifications-view';

/** Every notification of this login: the customer app's page and the shop dashboard's (`shop`). */
export function NotificationsScreen({ shop }: { shop?: ShopRole }) {
  const staff = shop === 'staff';
  const [unreadOnly, setUnreadOnly] = useState(false);
  const list = useNotifications(unreadOnly, { staff });
  const unread = useUnreadCount(staff);
  const mark = useMarkRead(staff);
  return (
    <NotificationsView
      shop={!!shop}
      notifications={list.data?.pages.flatMap((p) => p.notifications) ?? []}
      unreadCount={unread.data?.unreadCount ?? list.data?.pages[0]?.unreadCount ?? 0}
      unreadOnly={unreadOnly}
      onUnreadOnlyChange={setUnreadOnly}
      state={stateOf(list)}
      hasMore={!!list.hasNextPage}
      onLoadMore={() => void list.fetchNextPage()}
      onOpen={(n) => !n.read && mark.mutate({ ids: [n.id] })}
      onMarkAllRead={() => mark.mutate({ all: true })}
      onRetry={() => void list.refetch()}
    />
  );
}
