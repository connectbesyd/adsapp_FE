'use client';

import { Notice } from '@adsapp/ui';
import { PackagesLink } from '@/components/web-only';
import { useCanBuy } from '@/lib/native';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { isApiError } from '@adsapp/api';
import { Suspense, useEffect } from 'react';
import { AppointmentBoard } from '@/features/shop-appointments/appointment-board';
import { useShopCtx } from '@/queries/shop';
import { useAppointmentActions, useAppointmentDay, useAppointmentSettings } from '@/queries/shop-extras';

/**
 * Token board (S-22): GET /shop/appointments?date= (every queue the login
 * handles), polled every 30 s. Notifications link here with ?date=&queueId=;
 * the picked queue is a tab, kept in the URL.
 */
export default function AppointmentsPage() {
  return (
    <Suspense>
      <Board />
    </Suspense>
  );
}

function Board() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // A bad or impossible ?date= (old link, typo) falls back to today instead of an error (test report N-1).
  const raw = params.get('date');
  const date = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(`${raw}T00:00:00Z`)) ? raw : null;
  const queueId = params.get('queueId');
  const { role } = useShopCtx();
  const day = useAppointmentDay(date);
  const settings = useAppointmentSettings();
  const actions = useAppointmentActions();
  const canBuy = useCanBuy();
  const reason = settings.data?.reason;
  // A well-formed date the server still refuses (impossible day): go to today.
  const refused = !!date && isApiError(day.error, 'VALIDATION_FAILED');
  useEffect(() => {
    if (refused) router.replace(queueId ? `${pathname}?queueId=${queueId}` : pathname);
  }, [refused, router, pathname, queueId]);
  function go(d: string | null, q: string | null) {
    const sp = new URLSearchParams();
    if (d) sp.set('date', d);
    if (q) sp.set('queueId', q);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }
  return (
    <AppointmentBoard
      day={day.data}
      queueId={queueId}
      state={day.isPending ? 'loading' : day.isError ? 'error' : 'ready'}
      onRetry={() => void day.refetch()}
      onDate={(d) => go(d, queueId)}
      onQueue={(q) => go(date, q)}
      onStatus={async (a, status, reason) => {
        await actions.setStatus(a.id, { status: status as Exclude<typeof status, 'pending'>, reason });
      }}
      onWalkIn={async (q, s, v) => {
        await actions.addWalkIn({ queueId: q, date: day.data!.date, sessionStart: s.start, name: v.name, phone: v.phone, extra: v.extra });
      }}
      onClose={async (v) => {
        await actions.close({ queueId: v.queueId ?? undefined, date: day.data!.date, sessionStart: v.session?.start, toDate: v.toDate, reason: v.reason });
      }}
      onReopen={async (q, s) => {
        await actions.reopen({ queueId: q, date: day.data!.date, sessionStart: s.start });
      }}
      unavailable={
        reason === 'package' ? (
          <Notice
            tone="warning"
            title={
              canBuy
                ? 'Token booking comes with packages that include Appointments.'
                : "Your package doesn't include token booking."
            }
            action={
              role === 'owner' ? (
                <PackagesLink className="font-semibold underline">See packages</PackagesLink>
              ) : (
                <span className="text-sm">Ask the owner.</span>
              )
            }
          />
        ) : reason === 'off' ? (
          <Notice tone="warning">Bookings are off. Customers can’t book new tokens.</Notice>
        ) : reason === 'shop_not_live' ? (
          <Notice tone="info">Customers can book once your shop is live.</Notice>
        ) : null
      }
    />
  );
}
