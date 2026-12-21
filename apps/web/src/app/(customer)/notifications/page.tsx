'use client';

import { useState } from 'react';
import { RequireUser, stateOf } from '@/components/require-user';
import { NotificationsView } from '@/features/notifications/notifications-view';
import { useMarkRead, useNotifications, useUnreadCount } from '@/queries/account';

/** The bell (U-13). */
export default function NotificationsPage() {
  return (
    <RequireUser what="your notifications" title="Notifications">
      <Notifications />
    </RequireUser>
  );
}

function Notifications() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const list = useNotifications(unreadOnly);
  const unread = useUnreadCount();
  const mark = useMarkRead();
  return (
    <NotificationsView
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
