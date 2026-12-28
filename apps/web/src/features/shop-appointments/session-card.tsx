'use client';

import { errorMessage } from '@adsapp/api';
import {
  type AppointmentStatus,
  type ShopAppointment,
  type ShopAppointmentSession,
  tokenLabel,
} from '@adsapp/shared';
import { Badge, Button, Card } from '@adsapp/ui';
import { UserPlus } from 'lucide-react';
import { Phone } from '@/components/solid-icons';
import { toast } from 'sonner';
import { STATUS } from '@/features/appointments/customer-views';
import { patientLine } from '@/features/appointments/patient';
import { clock, phone as fmtPhone, time } from '@/lib/format';

const ACTION_LABEL: Partial<Record<AppointmentStatus, string>> = {
  confirmed: 'Approve',
  completed: 'Done',
  no_show: "Didn't come",
  rejected: 'Reject',
  cancelled: 'Cancel',
};

/** One session of a queue on the token board, with its tokens and the buttons the server allows. */
export function SessionCard({
  s,
  busyId,
  onAct,
  onWalkIn,
  onClose,
  onReopen,
}: {
  s: ShopAppointmentSession;
  busyId: string | null;
  onAct: (a: ShopAppointment, status: AppointmentStatus) => Promise<void>;
  onWalkIn: () => void;
  onClose: () => void;
  onReopen: () => Promise<void>;
}) {
  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-[18px]">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold">
            {clock(s.start)} – {clock(s.end)}
          </p>
          <p className="text-muted text-sm">
            Tokens #{s.firstToken}–#{s.lastToken} · {s.minutes} min each ·{' '}
            {s.closed ? 'Closed' : s.over ? 'Over' : `${s.tokensLeft} left`}
          </p>
          {s.closed && s.closedReason && (
            <p className="text-danger text-sm">Closed: {s.closedReason}</p>
          )}
        </div>
        {/* A session that is over takes no walk-ins (the server refuses them), and there's nothing left to close or reopen. */}
        {s.over ? null : s.closed ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void onReopen().catch((e: unknown) => toast.error(errorMessage(e)))}
          >
            Reopen
          </Button>
        ) : (
          <>
            <Button
              variant="soft"
              size="sm"
              leftIcon={<UserPlus className="size-4" />}
              onClick={onWalkIn}
            >
              Add walk-in
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close session
            </Button>
          </>
        )}
      </div>
      {s.appointments.length === 0 ? (
        <p className="text-muted text-sm">No tokens yet.</p>
      ) : (
        <ul className="divide-line flex flex-col divide-y">
          {s.appointments.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="bg-primary-soft text-primary-ink flex size-12 shrink-0 items-center justify-center rounded-full font-bold">
                  {a.token || tokenLabel({ number: a.tokenNumber, isExtra: a.isExtra })}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">
                    {a.name}{' '}
                    <span className="text-muted text-sm font-normal">· {time(a.expectedAt)}</span>
                  </p>
                  <p className="text-muted flex flex-wrap items-center gap-x-2 text-sm">
                    {a.phone && (
                      <a
                        href={`tel:${a.phone}`}
                        className="text-primary-ink inline-flex items-center gap-1 hover:underline"
                      >
                        <Phone className="size-3.5" aria-hidden /> {fmtPhone(a.phone)}
                      </a>
                    )}
                    <span>{a.source === 'offline' ? 'Walk-in' : 'Online'}</span>
                  </p>
                  {a.patient && (
                    <p className="text-ink text-sm">
                      {patientLine(a.patient)}
                      {a.patient.reason && (
                        <span className="text-muted"> · “{a.patient.reason}”</span>
                      )}
                    </p>
                  )}
                  {a.reason && <p className="text-muted text-sm">Reason: {a.reason}</p>}
                </div>
                <Badge tone={STATUS[a.status].tone} className="ml-auto sm:hidden">
                  {STATUS[a.status].label}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={STATUS[a.status].tone} className="hidden sm:inline-flex">
                  {STATUS[a.status].label}
                </Badge>
                {a.nextStatuses.map((n) => (
                  <Button
                    key={n}
                    size="sm"
                    variant={
                      n === 'confirmed' || n === 'completed'
                        ? 'primary'
                        : n === 'rejected' || n === 'cancelled'
                          ? 'danger-soft'
                          : 'outline'
                    }
                    loading={busyId === a.id}
                    onClick={() => void onAct(a, n)}
                  >
                    {ACTION_LABEL[n] ?? n}
                  </Button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
