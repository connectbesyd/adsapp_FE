'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type Redemption, type RedeemPreview, normalizeCouponCode } from '@adsapp/shared';
import { Badge, Button, Card, CardHeader, Field, Input, Notice } from '@adsapp/ui';
import { CheckCircle2, XCircle } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { date, dateTime, time } from '@/lib/format';
import { QrScanner } from './qr-scanner';

type Stage = { at: 'entry' } | { at: 'preview'; code: string; preview: RedeemPreview } | { at: 'done'; preview: RedeemPreview } | { at: 'failed'; message: string };

/**
 * Redeem space (S-13): scan the QR or type the code → see the offer, first
 * name and validity → one tap confirms. A second scan of the same coupon is
 * refused by the server (ALREADY_REDEEMED).
 */
export function RedeemView({
  recent,
  onPreview,
  onRedeem,
}: {
  recent: Redemption[];
  onPreview: (code: string) => Promise<RedeemPreview>;
  onRedeem: (code: string) => Promise<void>;
}) {
  const [stage, setStage] = useState<Stage>({ at: 'entry' });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function preview(raw: string) {
    // Typed codes are normalised like the server does; QR tokens are sent as read.
    const value = raw.length > 12 ? raw.trim() : normalizeCouponCode(raw);
    if (value.length < 6) {
      setFieldError('Codes have 8 letters and numbers.');
      return;
    }
    setBusy(true);
    setFieldError(null);
    try {
      const p = await onPreview(value);
      setStage({ at: 'preview', code: value, preview: p });
    } catch (e) {
      setStage({ at: 'failed', message: failText(e) });
    } finally {
      setBusy(false);
    }
  }

  async function confirm(c: string, p: RedeemPreview) {
    setBusy(true);
    try {
      await onRedeem(c);
      setStage({ at: 'done', preview: p });
      setCode('');
    } catch (e) {
      setStage({ at: 'failed', message: failText(e) });
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setStage({ at: 'entry' });
    setCode('');
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Redeem a coupon" subtitle="Scan the customer's QR or type their code." />
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex flex-col gap-5 p-4 sm:p-6">
          {stage.at === 'entry' && (
            <>
              <QrScanner paused={busy} onScan={(t) => void preview(t)} />
              <form
                className="flex items-start gap-2"
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  void preview(code);
                }}
              >
                <Field label="Or type the code" error={fieldError ?? undefined} className="min-w-0 flex-1">
                  {(p) => <Input {...p} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" spellCheck={false} autoCorrect="off" placeholder="Type the 8-letter code" className="h-14 font-mono text-xl tracking-[0.2em] uppercase placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:normal-case" maxLength={64} />}
                </Field>
                {/* Level with the input (label 20 px + 6 px gap), so an error under the input doesn't pull the button down. */}
                <Button type="submit" size="lg" className="mt-[1.625rem] h-14" loading={busy}>
                  Check
                </Button>
              </form>
            </>
          )}

          {stage.at === 'preview' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <Badge tone={stage.preview.status === 'active' ? 'success' : 'danger'} className="self-start">
                  {stage.preview.status === 'active' ? 'Valid coupon' : stage.preview.status === 'redeemed' ? 'Already used' : 'Expired'}
                </Badge>
                <p className="text-2xl font-semibold">{stage.preview.offer.discountLabel}</p>
                <p className="text-base">{stage.preview.offer.title}</p>
              </div>
              <dl className="grid grid-cols-2 gap-3 rounded-card bg-subtle p-4 text-sm">
                <div>
                  <dt className="text-sm text-muted">Customer</dt>
                  <dd className="font-semibold">{stage.preview.customerFirstName ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Code</dt>
                  <dd className="font-mono font-semibold tracking-wider">{stage.preview.code}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Valid until</dt>
                  <dd className="font-semibold">{date(stage.preview.expiresAt)}</dd>
                </div>
                {stage.preview.redeemedAt && (
                  <div>
                    <dt className="text-sm text-muted">Used</dt>
                    <dd className="font-semibold">{dateTime(stage.preview.redeemedAt)}</dd>
                  </div>
                )}
              </dl>
              {stage.preview.offer.terms && <p className="text-sm text-muted">Terms: {stage.preview.offer.terms}</p>}
              <div className="flex gap-3">
                <Button variant="outline" onClick={reset} disabled={busy}>
                  Back
                </Button>
                {stage.preview.status === 'active' && (
                  <Button size="lg" className="flex-1" loading={busy} onClick={() => void confirm(stage.code, stage.preview)}>
                    Confirm redeem
                  </Button>
                )}
              </div>
            </div>
          )}

          {stage.at === 'done' && (
            // Announced: the Confirm button that had focus is gone.
            <div role="status" className="flex flex-col items-center gap-3 py-8 text-center">
              <CheckCircle2 className="size-16 text-success" aria-hidden />
              <p className="text-2xl font-semibold">Redeemed</p>
              <p className="text-muted">
                {stage.preview.offer.discountLabel} for {stage.preview.customerFirstName ?? 'the customer'}. It can't be used again.
              </p>
              <Button size="lg" onClick={reset}>
                Redeem another
              </Button>
            </div>
          )}

          {stage.at === 'failed' && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <XCircle className="size-16 text-danger" aria-hidden />
              <p className="text-xl font-semibold">Can't redeem this</p>
              <Notice tone="danger">{stage.message}</Notice>
              <Button size="lg" onClick={reset}>
                Try another code
              </Button>
            </div>
          )}
        </Card>

        <Card className="flex flex-col gap-3 p-4 sm:p-5">
          <CardHeader title="Last 20 redemptions" />
          {recent.length === 0 ? (
            <p className="py-6 text-center text-muted">None yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {recent.map((r) => (
                <li key={r.claimId} className="flex flex-col gap-0.5 py-2.5">
                  <p className="flex justify-between gap-2 font-semibold">
                    <span className="truncate">{r.customerFirstName ?? 'A customer'} · {r.discountLabel}</span>
                    <span className="shrink-0 text-sm font-normal text-muted">{time(r.redeemedAt)}</span>
                  </p>
                  <p className="truncate text-sm text-muted">
                    {r.offerTitle}
                    {/* No "by —" when the server has no name for who confirmed it (test report T-11, UX P1-8). */}
                    {r.redeemedBy ? ` · by ${r.redeemedBy}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function failText(e: unknown): string {
  if (isApiError(e, 'ALREADY_REDEEMED')) {
    const at = e.detail<string>('redeemedAt');
    return at ? `This coupon was already redeemed on ${dateTime(at)}.` : errorMessage(e);
  }
  return errorMessage(e);
}
