'use client';

import { type ShopRequiredField, type ShopStatusCard } from '@adsapp/shared';
import { Card, Notice } from '@adsapp/ui';
import { CheckCircle2, CircleDashed, PauseCircle, ShieldAlert } from 'lucide-react';
import { Clock, Store } from '@/components/solid-icons';
import Link from 'next/link';
import { formatCountdown } from '@/components/form-error';
import { ShareButton } from '@/components/share-button';
import { date, time } from '@/lib/format';
import { useCountdown } from '@/lib/use-countdown';

export const MISSING_TEXT: Record<ShopRequiredField, { label: string; step: number }> = {
  name: { label: 'Shop name', step: 1 },
  category: { label: 'Category', step: 1 },
  location: { label: 'Location on the map', step: 2 },
  timings: { label: 'Opening hours', step: 4 },
  whatsapp: { label: 'WhatsApp number', step: 4 },
};

/** The one status card (S-03). Everything here comes from GET /shop/status. */
export function StatusCard({ card, shopSlug, shopName, owner = true }: { card: ShopStatusCard; shopSlug: string; shopName: string; /** Staff can't delete the owner's account. */ owner?: boolean }) {
  const goLiveAt = card.goLiveAt ? new Date(card.goLiveAt).getTime() : null;
  const left = useCountdown(goLiveAt);

  // Closed for good at the owner's request; the status stays `suspended`, but there is nothing to appeal.
  if (card.closedAt) {
    return (
      <Notice
        tone="info"
        icon={<Store className="size-6" />}
        title={`Your shop closed on ${date(card.closedAt)}`}
        action={
          owner && (
            <Link href="/profile/delete" className="font-semibold underline">
              Delete my account
            </Link>
          )
        }
      >
        {card.statusReason && `${card.statusReason} · `}Customers can’t see it any more and it can’t be opened again. {owner && 'Your invoices stay here until you delete your account.'}
      </Notice>
    );
  }

  switch (card.status) {
    case 'setting_up':
      return (
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            <CircleDashed className="size-8 text-muted" aria-hidden />
            <div>
              <h2 className="text-base font-semibold">Finish setting up your shop</h2>
              <p className="text-muted">Customers can't see it yet.</p>
            </div>
          </div>
          {card.missing.length > 0 && (
            <ul className="flex flex-col gap-1.5">
              {card.missing.map((m) => (
                <li key={m}>
                  <Link href={`/shop/setup/${MISSING_TEXT[m].step}`} className="text-sm font-medium text-primary-ink hover:underline">
                    Add {MISSING_TEXT[m].label.toLowerCase()} →
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/shop/setup/${Math.min(card.wizardStep + 1, 5)}`} className="inline-flex h-11 items-center justify-center self-start rounded-control bg-primary px-5 font-semibold text-white hover:bg-primary-hover">
            Continue setup
          </Link>
        </Card>
      );
    case 'going_live':
      return (
        <Card className="flex flex-col gap-3 bg-warning-soft p-5">
          <div className="flex items-center gap-3">
            <Clock className="size-8 text-warning" aria-hidden />
            <div>
              <h2 className="text-base font-semibold">Your shop goes live at {card.goLiveAt ? time(card.goLiveAt) : 'soon'}</h2>
              <p className="text-ink">
                {left > 0 ? <>In <strong className="font-mono">{formatCountdown(left)}</strong>. </> : 'Any moment now. '}
                Add offers, coupons and items now — they go live with the shop.
              </p>
            </div>
          </div>
        </Card>
      );
    case 'live':
      return (
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-7 shrink-0 text-success" aria-hidden />
            <div className="min-w-0">
              <h2 className="text-base font-semibold leading-tight">Your shop is live</h2>
              <p className="mt-1 text-sm text-muted">People nearby can find it, follow it and see your offers.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
            <Link href={`/s/${shopSlug}`} className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-control border border-line px-4 font-semibold hover:bg-subtle">
              View shop page
            </Link>
            <ShareButton variant="button" className="w-full sm:w-auto" title={shopName} text={`${shopName} is on Adsapp`} path={`/s/${shopSlug}`} />
          </div>
        </Card>
      );
    case 'paused':
      return (
        <Notice tone="danger" icon={<PauseCircle className="size-6" />} title="Your shop is paused" action={<Link href="/shop/help" className="font-semibold underline">Contact support</Link>}>
          {card.statusReason ?? 'Adsapp paused your shop.'} Customers can't see it until it is restored.
        </Notice>
      );
    case 'suspended':
      return (
        <Notice tone="danger" icon={<ShieldAlert className="size-6" />} title="Your shop is suspended" action={<Link href="/shop/help" className="font-semibold underline">Appeal</Link>}>
          {card.statusReason ?? 'Adsapp suspended your shop.'} Customers can't see it. You can still finish the orders you have and see your billing. Contact support if you think this is a mistake.
        </Notice>
      );
  }
}
