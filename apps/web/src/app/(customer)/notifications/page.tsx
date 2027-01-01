'use client';

import { RequireUser } from '@/components/require-user';
import { NotificationsScreen } from '@/features/notifications/notifications-screen';

/** The bell (U-13). */
export default function NotificationsPage() {
  return (
    <RequireUser what="your notifications" title="Notifications">
      <NotificationsScreen />
    </RequireUser>
  );
}
