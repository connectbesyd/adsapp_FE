'use client';

import { NotificationsScreen } from '@/features/notifications/notifications-screen';
import { useShopCtx } from '@/queries/shop';

/** "See all" under the dashboard's bell, for the owner and for staff logins. */
export default function ShopNotificationsPage() {
  const { role } = useShopCtx();
  return <NotificationsScreen shop={role} />;
}
