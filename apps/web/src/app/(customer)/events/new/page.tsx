'use client';

import { Button, Card, EmptyState, Spinner } from '@adsapp/ui';
import { Smartphone } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { useLoginGate } from '@/features/auth/login-gate';
import { EventForm } from '@/features/events/event-form';
import { NoPostingInApp } from '@/features/events/no-posting-in-app';
import { usePayEvent } from '@/features/events/use-pay-event';
import { useCanBuy } from '@/lib/native';
import { useUserSession } from '@/lib/session';
import { useProfile } from '@/queries/account';
import { useEventActions, useEventPricing } from '@/queries/community';

/**
 * Post an event (U-31): POST /events (draft), then pay to go live. Posting
 * needs a mobile number verified by a WhatsApp code (the server answers
 * PHONE_NOT_VERIFIED on photo uploads, create and checkout), so it is asked
 * for before the form, not after the photos are chosen.
 */
export default function NewEventPage() {
  const canBuy = useCanBuy();
  if (!canBuy) return <NoPostingInApp />;
  return (
    <RequireUser what="your events" title="Post an event">
      <NewEvent />
    </RequireUser>
  );
}

function NewEvent() {
  const profile = useProfile();
  const { verifiedPhone } = useLoginGate();
  if (profile.isPending) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  }
  // If the profile didn't load, show the form: the server still decides.
  if (profile.data && !profile.data.phoneVerified) {
    return (
      <Card>
        <EmptyState
          icon={<Smartphone className="size-6" />}
          title="Verify your mobile number to post an event"
          body="We send a code on WhatsApp. People coming to your event, and Adsapp, can then reach a real person."
          action={
            <Button onClick={() => void verifiedPhone('Events need a verified mobile number.')}>
              Verify mobile number
            </Button>
          }
        />
      </Card>
    );
  }
  return <EventFormScreen />;
}

function EventFormScreen() {
  const router = useRouter();
  const session = useUserSession();
  const pricing = useEventPricing();
  const actions = useEventActions();
  const { pay } = usePayEvent();
  return (
    <EventForm
      event={null}
      pricing={pricing.data ?? null}
      isOwner={session.user?.role === 'owner'}
      upload={actions.upload}
      onSave={async (body, andPay) => {
        const e = await actions.create(body);
        if (andPay) await pay(e);
        else toast.success('Draft saved. Pay for it to go live.');
        router.push('/events/mine');
      }}
    />
  );
}
