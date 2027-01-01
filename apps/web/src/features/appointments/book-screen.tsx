'use client';

import { isApiError } from '@adsapp/api';
import { type CustomerAppointment } from '@adsapp/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { useLoginGate } from '@/features/auth/login-gate';
import { useUserSession } from '@/lib/session';
import { useProfile } from '@/queries/account';
import { useAvailability, useBookAppointment } from '@/queries/community';
import { BookView } from './book-view';
import { PickView } from './pick-view';

/**
 * Book a token (U-35, U-36), like booking a film (owner, 30 Dec 2026): /s/<slug>/book shows
 * who can be booked as photo tiles, /s/<slug>/book/<queueId> is one of them with the photo on
 * top, the days and the times. A shop with only one goes straight to the second.
 *
 * GET /browse/shops/:slug/appointments?queueId=&date=, POST /appointments. Booking needs the
 * account's mobile number verified by a WhatsApp code (PHONE_NOT_VERIFIED): asked for in a
 * sheet, then the booking goes ahead.
 */
export function BookScreen({ slug, queueId = null }: { slug: string; queueId?: string | null }) {
  const [day, setDay] = useState<string | null>(null);
  const availability = useAvailability(slug, day, queueId);
  const session = useUserSession();
  const profile = useProfile();
  const book = useBookAppointment();
  const { requireLogin, verifiedPhone } = useLoginGate();
  const [booked, setBooked] = useState<CustomerAppointment | null>(null);
  const p = profile.data;
  const { data } = availability;
  const state = availability.isPending ? 'loading' : availability.isError ? 'error' : 'ready';
  const retry = () => void availability.refetch();

  // Until the answer is here there's no telling one from several: show the tiles' skeleton.
  if (!queueId && (!data || data.queues.length > 1))
    return <PickView slug={slug} data={data} state={state} onRetry={retry} />;

  return (
    <BookView
      slug={slug}
      queueId={queueId}
      data={data}
      state={state}
      onRetry={retry}
      onDate={setDay}
      defaults={{ name: p?.name ?? '', phone: (p?.phone ?? '').replace(/^\+91/, '') }}
      booked={booked}
      onBookAnother={() => setBooked(null)}
      onBook={async (s, v, done) => {
        if (session.status !== 'authenticated') {
          requireLogin(
            () => undefined,
            'Log in to book a token. Then tap “Get my token” again.',
          );
          return;
        }
        const why = 'Bookings need a verified mobile number, so the shop can reach you.';
        if (!(await verifiedPhone(why))) return;
        const body = {
          shopId: data!.shop.id,
          queueId: data!.queueId!,
          date: data!.date,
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
