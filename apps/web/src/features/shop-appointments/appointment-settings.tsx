'use client';

import { errorMessage } from '@adsapp/api';
import {
  APPOINTMENT_LIMITS,
  type AppointmentSchedule,
  type AppointmentSettings,
  type CreateAppointmentQueueInput,
  type StaffMember,
  type UpdateAppointmentQueueInput,
  type UpdateAppointmentSettingsInput,
} from '@adsapp/shared';
import { Card, CardHeader, Input, Notice, Segmented, Switch } from '@adsapp/ui';
import { PackagesLink } from '@/components/web-only';
import { useCanBuy } from '@/lib/native';
import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/page-header';
import { QueueList } from './queue-list';
import { QueueScheduleEditor } from './queue-schedule-editor';

const REASON_TEXT = {
  package: 'Token booking comes with packages that include Appointments.',
  off: 'Bookings are off. Customers can’t book until you switch them on.',
  no_sessions: 'Add a doctor, chair or counter with at least one session so customers can book.',
  shop_not_live: 'Customers can book once your shop is live.',
} as const;

/**
 * Appointment settings (S-21): booking switches and window (owner), the
 * queues (doctors, chairs, counters; owner), and the weekly sessions of the
 * queue picked (owner and the staff who handle it). Every rule is the server's.
 */
export function AppointmentSettingsView({
  settings,
  isOwner,
  staff,
  onSaveSettings,
  onSaveSchedule,
  onCreateQueue,
  onUpdateQueue,
  onDeleteQueue,
  uploadPhoto,
}: {
  settings: AppointmentSettings;
  isOwner: boolean;
  staff: StaffMember[];
  onSaveSettings: (v: UpdateAppointmentSettingsInput) => Promise<void>;
  onSaveSchedule: (queueId: string, s: AppointmentSchedule) => Promise<void>;
  onCreateQueue: (v: CreateAppointmentQueueInput) => Promise<AppointmentSettings>;
  onUpdateQueue: (queueId: string, v: UpdateAppointmentQueueInput) => Promise<void>;
  onDeleteQueue: (queueId: string) => Promise<void>;
  /** Uploads a doctor's or service's photo and resolves with its key. */
  uploadPhoto: (file: File, onProgress: (f: number) => void) => Promise<string>;
}) {
  const [daysAhead, setDaysAhead] = useState(String(settings.daysAhead));
  const [picked, setPicked] = useState<string | null>(null);
  const canBuy = useCanBuy();
  // The queue picked, or the first one (also after the picked one was deleted).
  const queue = settings.queues.find((q) => q.id === picked) ?? settings.queues[0] ?? null;

  function patch(v: UpdateAppointmentSettingsInput) {
    onSaveSettings(v).catch((e: unknown) => toast.error(errorMessage(e)));
  }

  return (
    <div className="flex flex-col gap-4 pb-24 sm:gap-6">
      <PageHeader
        title="Sessions & settings"
        back={{ href: '/shop/appointments', label: 'Back to the token board' }}
      />
      {settings.reason ? (
        <Notice
          tone="warning"
          title={
            settings.reason === 'package' && !canBuy
              ? "Your package doesn't include token booking."
              : REASON_TEXT[settings.reason]
          }
          action={
            settings.reason === 'package' ? (
              isOwner ? (
                <PackagesLink className="font-semibold underline">See packages</PackagesLink>
              ) : (
                <span className="text-sm">Ask the owner.</span>
              )
            ) : undefined
          }
        />
      ) : (
        <Notice tone="success">Customers can book tokens now.</Notice>
      )}

      <Card className="flex flex-col gap-3 p-4 sm:p-6">
        <CardHeader title="Bookings" />
        {!isOwner && <p className="text-muted text-sm">Only the owner can change these.</p>}
        <Switch
          label="Take bookings"
          checked={settings.enabled}
          disabled={!isOwner}
          onChange={(enabled) => patch({ enabled })}
        />
        <Switch
          label="Approve bookings automatically"
          description="Off: you or your staff approve each booking."
          checked={settings.autoApprove}
          disabled={!isOwner}
          onChange={(autoApprove) => patch({ autoApprove })}
        />
        <Switch
          label="Ask for patient details"
          description="For clinics: customers also give the patient's age, gender, first visit or follow-up, and the reason. Booking then says doctor and patient."
          checked={settings.askPatientDetails}
          disabled={!isOwner}
          onChange={(askPatientDetails) => patch({ askPatientDetails })}
        />
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-ink">Customers can book</span>
          <Segmented<'days' | 'month_end'>
            label="Booking window"
            value={settings.windowMode}
            onChange={(windowMode) => isOwner && patch({ windowMode })}
            options={[
              { value: 'days', label: 'The next days' },
              { value: 'month_end', label: 'Till month end' },
            ]}
          />
          {settings.windowMode === 'days' && (
            <label className="flex items-center gap-2 text-sm">
              Next
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={APPOINTMENT_LIMITS.MAX_DAYS_AHEAD}
                value={daysAhead}
                disabled={!isOwner}
                onChange={(e) => setDaysAhead(e.target.value)}
                onBlur={() =>
                  Number(daysAhead) !== settings.daysAhead &&
                  patch({ daysAhead: Number(daysAhead) })
                }
                className="w-20"
              />
              days, today included
            </label>
          )}
        </div>
      </Card>

      <QueueList
        settings={settings}
        isOwner={isOwner}
        staff={staff}
        selectedId={queue?.id ?? null}
        onSelect={setPicked}
        onCreate={async (v) => {
          const next = await onCreateQueue(v);
          // Open the new one's sessions: it's the one not there before.
          const added = next.queues.find((q) => !settings.queues.some((o) => o.id === q.id));
          if (added) setPicked(added.id);
        }}
        onUpdate={onUpdateQueue}
        onDelete={onDeleteQueue}
        uploadPhoto={uploadPhoto}
      />

      {queue && (
        <QueueScheduleEditor
          key={`${queue.id}:${queue.frozenDates.join()}`}
          queue={queue}
          showName={settings.queues.length > 1}
          onSave={(schedule) => onSaveSchedule(queue.id, schedule)}
        />
      )}
    </div>
  );
}
