'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { phoneSchema, type ShopWhatsapp, type WhatsappCreditEntry, type WhatsappPack } from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Field, Notice, PrefixInput, Sheet, Skeleton, Switch } from '@adsapp/ui';
import { MessageCircle } from '@/components/solid-icons';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { When } from '@/components/when';
import { CodeStep } from '@/features/auth/otp-steps';
import { applyServerError } from '@/lib/forms';
import { ago, phone as fmtPhone, rupees } from '@/lib/format';

function monthName(m: string): string {
  return new Date(`${m}-01T00:00:00+05:30`).toLocaleDateString('en-IN', { month: 'long', timeZone: 'Asia/Kolkata' });
}

function entryText(e: WhatsappCreditEntry): string {
  switch (e.kind) {
    case 'recharge':
      return 'Credits bought';
    case 'message':
      return e.orderNumber ? `Order alert #${e.orderNumber}` : 'Order alert';
    case 'refund':
      return 'Not delivered, credit returned';
    case 'adjustment':
      return `By Adsapp${e.note ? `: ${e.note}` : ''}`;
  }
}

/**
 * WhatsApp order alerts (S-25): every new order goes to the owner's WhatsApp,
 * one credit each. The status, credits and packs all come from the server;
 * orders never depend on it.
 */
/** When the next code may be asked for (seconds from the API → epoch ms). */
const resendAtFrom = (waitSeconds: number) => Date.now() + waitSeconds * 1000;

export function WhatsappView({
  wa,
  packs,
  history,
  historyState,
  hasMoreHistory,
  loadingMoreHistory,
  onMoreHistory,
  onToggle,
  onSendCode,
  onVerify,
  onBuy,
  buyingCode,
}: {
  wa: ShopWhatsapp;
  packs: WhatsappPack[] | null;
  history: WhatsappCreditEntry[];
  historyState: 'loading' | 'error' | 'ready';
  hasMoreHistory: boolean;
  loadingMoreHistory: boolean;
  onMoreHistory: () => void;
  onToggle: (on: boolean) => Promise<void>;
  /** Resolves with seconds until a new code can be asked for. */
  onSendCode: (phone: string) => Promise<number>;
  onVerify: (phone: string, code: string) => Promise<void>;
  onBuy: (pack: WhatsappPack) => void;
  buyingCode: string | null;
}) {
  const [verifying, setVerifying] = useState(false);
  const [toggling, setToggling] = useState(false);
  const c = wa.credits;
  const off = !wa.available;

  async function toggle(on: boolean) {
    setToggling(true);
    try {
      await onToggle(on);
    } catch (e) {
      if (isApiError(e, 'WHATSAPP_NUMBER_NOT_VERIFIED')) setVerifying(true);
      else toast.error(errorMessage(e));
    } finally {
      setToggling(false);
    }
  }

  const status =
    wa.pausedReason === null
      ? { tone: 'success' as const, text: `Alerts are on: orders go to ${fmtPhone(wa.alertNumber)}.` }
      : wa.pausedReason === 'unavailable'
        ? { tone: 'warning' as const, text: "WhatsApp alerts aren't available yet." }
        : wa.pausedReason === 'off'
          ? { tone: 'info' as const, text: 'Alerts are off.' }
          : wa.pausedReason === 'no_number'
            ? { tone: 'warning' as const, text: 'Verify a number to get alerts.' }
            : { tone: 'danger' as const, text: 'No credits left. Orders still come in, but without WhatsApp.' };

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="WhatsApp order alerts" subtitle="Get every new order on WhatsApp, with the full order." />
      <Notice tone={status.tone}>{status.text}</Notice>
      {!wa.deliveryActive && (
        <Notice tone="info" action={<Link href="/shop/billing" className="font-semibold underline">See packages</Link>}>
          Alerts are for home-delivery orders. They come with packages that include Delivery.
        </Notice>
      )}

      <Card className="flex flex-col gap-4 p-4 sm:p-6">
        <CardHeader title="Alerts" />
        <Switch label="Send me order alerts on WhatsApp" checked={wa.enabled} disabled={off || toggling} onChange={(on) => void toggle(on)} />
        <div className="rounded-control bg-subtle flex flex-wrap items-center gap-3 p-3">
          <MessageCircle className="text-success size-5" aria-hidden />
          <p className="min-w-0 flex-1 text-sm">
            {wa.alertNumber ? (
              <>
                Alert number <strong>{fmtPhone(wa.alertNumber)}</strong>
                {wa.verifiedAt && <span className="text-muted text-sm"> · verified</span>}
              </>
            ) : (
              <span className="text-muted">No alert number yet</span>
            )}
          </p>
          <Button variant="soft" size="sm" disabled={off} onClick={() => setVerifying(true)}>
            {wa.alertNumber ? 'Change number' : 'Add number'}
          </Button>
        </div>
      </Card>

      <Card className="flex flex-col gap-4 p-4 sm:p-6">
        <CardHeader title="Credits" />
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <p className="text-4xl font-bold">{c.total.toLocaleString('en-IN')}</p>
            <p className="text-muted text-sm">credits left</p>
          </div>
          <dl className="grid gap-1 text-sm">
            <div>
              <dt className="inline">This month ({monthName(c.month)}): </dt>
              <dd className="inline font-semibold">
                {c.planLeft} of {c.planAllowance} from your package
              </dd>
            </div>
            <div>
              <dt className="inline">Bought: </dt>
              <dd className="inline font-semibold">{c.paid.toLocaleString('en-IN')} (never expire)</dd>
            </div>
          </dl>
        </div>
        <p className="text-muted text-sm">1 order alert = 1 credit. Package credits are used first and reset on the 1st. An alert WhatsApp can't deliver gives its credit back.</p>
      </Card>

      <Card className="flex flex-col gap-4 p-4 sm:p-6">
        <CardHeader title="Buy credits" />
        {packs === null ? (
          <Skeleton className="h-24" />
        ) : packs.length === 0 ? (
          <p className="text-muted text-sm">No credit packs on sale yet.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-3">
            {packs.map((p) => (
              <li key={p.code}>
                <Card className="border-line flex h-full flex-col gap-2 border p-4">
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-2xl font-bold">{p.credits.toLocaleString('en-IN')} credits</p>
                  <p className="text-muted text-sm">{p.buyable ? `${rupees(p.priceWithGst)} incl. GST` : 'Not on sale yet'}</p>
                  <Button className="mt-auto" disabled={!p.buyable || off || buyingCode !== null} loading={buyingCode === p.code} onClick={() => onBuy(p)}>
                    Buy
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        )}
        <p className="text-muted text-sm">The GST invoice is in Plan & billing → Payments.</p>
      </Card>

      <Card className="flex flex-col gap-2 p-4 sm:p-6">
        <CardHeader title="History" />
        {historyState === 'loading' ? (
          <Skeleton className="h-24" />
        ) : historyState === 'error' ? (
          <ErrorState />
        ) : history.length === 0 ? (
          <EmptyState title="No credit activity yet" />
        ) : (
          <ul className="divide-line flex flex-col divide-y">
            {history.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{entryText(e)}</p>
                  <p className="text-muted text-sm">
                    <When>{ago(e.createdAt)}</When>
                  </p>
                </div>
                <Badge tone={e.source === 'paid' ? 'primary' : 'neutral'}>{e.source === 'paid' ? 'Bought' : 'Package'}</Badge>
                <span className={e.credits > 0 ? 'text-success w-14 text-right font-semibold' : 'w-14 text-right font-semibold'}>
                  {e.credits > 0 ? `+${e.credits}` : e.credits}
                </span>
              </li>
            ))}
          </ul>
        )}
        {hasMoreHistory && (
          <Button variant="outline" loading={loadingMoreHistory} onClick={onMoreHistory}>
            Show more
          </Button>
        )}
      </Card>

      <VerifySheet open={verifying} onClose={() => setVerifying(false)} suggested={wa.alertNumber ?? wa.suggestedNumber} onSendCode={onSendCode} onVerify={onVerify} />
    </div>
  );
}

function VerifySheet({ open, onClose, suggested, onSendCode, onVerify }: { open: boolean; onClose: () => void; suggested: string | null; onSendCode: (phone: string) => Promise<number>; onVerify: (phone: string, code: string) => Promise<void> }) {
  const [sent, setSent] = useState<{ phone: string; resendAt: number } | null>(null);
  const form = useForm<{ phone: string }>({ mode: 'onBlur', reValidateMode: 'onBlur', values: { phone: (suggested ?? '').replace(/^\+91/, '') } });

  function close() {
    setSent(null);
    onClose();
  }

  return (
    <Sheet open={open} onClose={close} title="Alert number" description="We send a code to this number on WhatsApp." size="sm">
      {sent ? (
        <CodeStep
          channel="whatsapp"
          target={sent.phone}
          resendAt={sent.resendAt}
          onSubmit={async (code) => {
            await onVerify(sent.phone, code);
            toast.success('Number verified. Alerts are on.');
            close();
          }}
          onResend={async () => setSent({ ...sent, resendAt: Date.now() + (await onSendCode(sent.phone)) * 1000 })}
          onChangeTarget={() => setSent(null)}
        />
      ) : (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit(async (v) => {
            const r = phoneSchema.safeParse(v.phone);
            if (!r.success) {
              form.setError('phone', { message: r.error.issues[0]?.message ?? 'Enter a mobile number' });
              return;
            }
            try {
              const wait = await onSendCode(r.data);
              setSent({ phone: r.data, resendAt: resendAtFrom(wait) });
            } catch (e) {
              applyServerError(form, e, { RATE_LIMITED: "You've asked for too many codes today. Try tomorrow." });
            }
          })}
        >
          <Field label="WhatsApp number" required error={form.formState.errors.phone?.message}>
            {(p) => <PrefixInput {...p} prefix="+91" type="tel" inputMode="numeric" maxLength={14} {...form.register('phone')} />}
          </Field>
          <FormError errors={form.formState.errors} />
          <Button type="submit" size="lg" block loading={form.formState.isSubmitting}>
            Send code
          </Button>
        </form>
      )}
    </Sheet>
  );
}
