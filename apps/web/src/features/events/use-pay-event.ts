'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type MyEvent } from '@adsapp/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { payOrderWithRazorpay } from '@/lib/razorpay';
import { useUserSession } from '@/lib/session';
import { useEventActions } from '@/queries/community';

/**
 * Pay for a draft event (U-31): the server opens a Razorpay order, Checkout
 * takes the money, and the event goes live only once the server has verified
 * the payment (POST /events/:id/checkout/verify). Closing Checkout changes
 * nothing; the draft stays.
 */
export function usePayEvent() {
  const actions = useEventActions();
  const session = useUserSession();
  const [payingId, setPayingId] = useState<string | null>(null);

  async function pay(e: Pick<MyEvent, 'id'>): Promise<MyEvent | null> {
    setPayingId(e.id);
    try {
      const c = await actions.checkout(e.id);
      const result = await payOrderWithRazorpay(c, { name: session.user?.name });
      const live = await actions.verify(e.id, result);
      toast.success('Paid. Your event is live.');
      return live;
    } catch (err) {
      if ((err as Error).name !== 'AbortError') toast.error(isApiError(err) || !(err instanceof Error) ? errorMessage(err) : err.message);
      return null;
    } finally {
      setPayingId(null);
    }
  }

  return { pay, payingId };
}
