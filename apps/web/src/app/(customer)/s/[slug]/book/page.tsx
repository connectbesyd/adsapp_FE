'use client';

import { isApiError } from '@adsapp/api';
import { type CustomerAppointment } from '@adsapp/shared';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { useLoginGate } from '@/features/auth/login-gate';
import { BookView } from '@/features/appointments/book-view';
import { useUserSession } from '@/lib/session';
import { useProfile } from '@/queries/account';
import { useAvailability, useBookAppointment } from '@/queries/community';

/**
 * Book a token (U-35, U-36): GET /browse/shops/:slug/appointments?queueId=&date=,
 * POST /appointments. Clinics with several doctors (queues) get a picker.
 * Booking needs the account's mobile number verified by a WhatsApp code
 * (PHONE_NOT_VERIFIED): asked for in a sheet, then the booking goes ahead.
 */
export default function BookPage() {
  const { slug } = useParams<{ slug: string }>();
  const [day, setDay] = useState<string | null>(null);
  const [queueId, setQueueId] = useState<string | null>(null);
  const availability = useAvailability(slug, day, queueId);
  const session = useUserSession();
  const profile = useProfile();
  const book = useBookAppointment();
  const { requireLogin, verifiedPhone } = useLoginGate();
  const [booked, setBooked] = useState<CustomerAppointment | null>(null);
  const p = profile.data;
  return (
    <BookView
      slug={slug}
      data={availability.data}
      state={availability.isPending ? 'loading' : availability.isError ? 'error' : 'ready'}
      onRetry={() => void availability.refetch()}
      onDate={setDay}
      onQueue={(q) => {
        // Another doctor has other days: start from their first one.
        setQueueId(q);
        setDay(null);
      }}
      defaults={{ name: p?.name ?? '', phone: (p?.phone ?? '').replace(/^\+91/, '') }}
      booked={booked}
      onBook={async (s, v, done) => {
        if (session.status !== 'authenticated') {
          requireLogin(() => undefined, 'Log in to book a token. Then tap “Get my token” again.');
          return;
        }
        const why = 'Bookings need a verified mobile number, so the shop can reach you.';
        if (!(await verifiedPhone(why))) return;
        const body = {
          shopId: availability.data!.shop.id,
          queueId: availability.data!.queueId!,
          date: availability.data!.date,
          sessionStart: s.start,
          name: v.name,
          phone: v.phone,
          patient: v.patient,
        };
        try {
          let a: CustomerAppointment;
          try {
            a = await book(body);
          } catch (e) {
            // Our copy of the profile was out of date: verify, then try once more.
            if (
              !isApiError(e, 'PHONE_NOT_VERIFIED') ||
              !(await verifiedPhone(why, { recheck: true }))
            )
              throw e;
            a = await book(body);
          }
          setBooked(a);
          done();
          toast.success(`Token ${a.token} booked`);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (e) {
          // The day changed under us: show the server's current sessions.
          if (
            isApiError(e, 'SESSION_FULL') ||
            isApiError(e, 'SESSION_UNAVAILABLE') ||
            isApiError(e, 'APPOINTMENTS_UNAVAILABLE')
          )
            void availability.refetch();
          throw e;
        }
      }}
    />
  );
}
