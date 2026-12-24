'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type WhatsappPack } from '@adsapp/shared';
import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useState } from 'react';
import { toast } from 'sonner';
import { WhatsappView } from '@/features/shop-whatsapp/whatsapp-view';
import { payOrderWithRazorpay } from '@/lib/razorpay';
import { useShopWhatsapp, useWhatsappActions, useWhatsappHistory, useWhatsappPacks } from '@/queries/shop-extras';

/** WhatsApp order alerts (S-25): /shop/whatsapp, number verify, credit packs (Razorpay order), history. */
export default function WhatsappPage() {
  const wa = useShopWhatsapp();
  const packs = useWhatsappPacks();
  const history = useWhatsappHistory();
  const actions = useWhatsappActions();
  const [buying, setBuying] = useState<string | null>(null);

  async function buy(p: WhatsappPack) {
    // One checkout at a time: a second pack's Razorpay window would race the first.
    if (buying) return;
    setBuying(p.code);
    try {
      const c = await actions.recharge(p.code);
      const r = await payOrderWithRazorpay(c);
      await actions.verifyRecharge(r);
      toast.success(`${c.credits.toLocaleString('en-IN')} credits added`);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      if (isApiError(e, 'PAYMENT_INVALID')) toast.error(`${errorMessage(e)} If money left your account, the credits arrive within a few minutes.`);
      else toast.error(isApiError(e) || !(e instanceof Error) ? errorMessage(e) : e.message);
      void packs.refetch();
    } finally {
      setBuying(null);
    }
  }

  if (wa.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (wa.isError) return <Card><ErrorState onRetry={() => void wa.refetch()} /></Card>;
  return (
    <WhatsappView
      wa={wa.data}
      packs={packs.data?.packs ?? (packs.isError ? [] : null)}
      history={history.data?.pages.flatMap((p) => p.items) ?? []}
      historyState={history.isPending ? 'loading' : history.isError ? 'error' : 'ready'}
      hasMoreHistory={!!history.hasNextPage}
      loadingMoreHistory={history.isFetchingNextPage}
      onMoreHistory={() => void history.fetchNextPage()}
      onToggle={actions.setEnabled}
      onSendCode={async (phone) => (await actions.sendCode(phone)).resendIn}
      onVerify={actions.verify}
      onBuy={(p) => void buy(p)}
      buyingCode={buying}
    />
  );
}
