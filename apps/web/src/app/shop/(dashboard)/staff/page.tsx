'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { StaffView } from '@/features/shop-settings/staff-view';
import { useStaff, useStaffActions } from '@/queries/shop';

/** Staff logins (S-18). Owner only. */
export default function StaffPage() {
  const list = useStaff();
  const { add, reset, remove } = useStaffActions();
  if (list.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (list.isError) return <Card><ErrorState onRetry={() => void list.refetch()} /></Card>;
  return <StaffView list={list.data} onAdd={add} onReset={(s) => reset(s.id)} onRemove={(s) => remove(s.id)} />;
}
