'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { AppointmentSettingsView } from '@/features/shop-appointments/appointment-settings';
import { uploadShopMedia, useShopCtx, useStaff } from '@/queries/shop';
import { useAppointmentActions, useAppointmentSettings } from '@/queries/shop-extras';

/**
 * Appointment settings (S-21): GET/PUT /shop/appointments/settings, and the
 * queues (doctors, chairs, counters) with their sessions under
 * /shop/appointments/queues.
 */
export default function AppointmentSettingsPage() {
  const { client, role } = useShopCtx();
  const isOwner = role === 'owner';
  const settings = useAppointmentSettings();
  const staff = useStaff({ enabled: isOwner });
  const actions = useAppointmentActions();
  if (settings.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (settings.isError) return <Card><ErrorState onRetry={() => void settings.refetch()} /></Card>;
  return (
    <AppointmentSettingsView
      settings={settings.data}
      isOwner={isOwner}
      staff={staff.data?.staff ?? []}
      onSaveSettings={actions.saveSettings}
      onSaveSchedule={actions.saveSchedule}
      onCreateQueue={actions.createQueue}
      onUpdateQueue={actions.updateQueue}
      onDeleteQueue={actions.deleteQueue}
      uploadPhoto={(f, p) => uploadShopMedia(client, 'queue', f, p)}
    />
  );
}
