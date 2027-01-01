'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type RedeemPreview, normalizeCouponCode } from '@adsapp/shared';
import { Badge, Button, Card, Field, Input, Notice, Segmented } from '@adsapp/ui';
import { CheckCircle2, Keyboard, ScanLine, XCircle } from 'lucide-react';
import { Ticket } from '@/components/solid-icons';
import { type FormEvent, type ReactNode, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { date, dateTime, rupees } from '@/lib/format';
import { QrScanner } from './qr-scanner';

type Stage =
  | { at: 'entry' }
  | { at: 'preview'; code: string; preview: RedeemPreview }
  | { at: 'done'; preview: RedeemPreview }
  | { at: 'failed'; message: string };

/**
 * Redeem space (S-13): scan the QR or type the code → see the offer, first
 * name and validity → one tap confirms. A second scan of the same coupon is
 * refused by the server (ALREADY_REDEEMED). Owner's design (21 Dec 2026): "Scan QR" and
 * "Type code" tabs, today's count at the top right, and the redemptions list under it
 * on every screen (29 Dec 2026; it used to sit beside it on laptops).
 */
export function RedeemView({
  todayCount,
  onPreview,
  onRedeem,
  history,
}: {
  /** Every redemption since India midnight, from the server. */
  todayCount?: number;
  onPreview: (code: string) => Promise<RedeemPreview>;
  onRedeem: (code: string) => Promise<void>;
  /** The redemptions list, under the scanner. */
  history: ReactNode;
}) {
  const [stage, setStage] = useState<Stage>({ at: 'entry' });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [tab, setTab] = useState<'scan' | 'type'>('scan');
  /** Set when "Type code instead" switches tabs, so the input takes focus then (not on first load). */
  const [focusCode, setFocusCode] = useState(false);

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
      <PageHeader
        title="Redeem a coupon"
        actions={
          todayCount !== undefined && (
            <p className="flex flex-col items-end leading-tight" aria-live="polite">
              <span className="text-ink text-2xl font-bold tabular-nums">
                {todayCount.toLocaleString('en-IN')}
              </span>
              <span className="text-muted text-xs">redeemed today</span>
            </p>
          )
        }
      />
      <Card className="flex flex-col gap-5 p-4 sm:p-6">
        {stage.at === 'entry' && (
          <>
            <Segmented
              label="How to redeem"
              value={tab}
              onChange={(t) => {
                setTab(t);
                setFocusCode(t === 'type');
              }}
              className="grid w-full grid-cols-2 [&>label]:h-11"
              options={[
                {
                  value: 'scan',
                  label: (
                    <span className="flex items-center gap-2">
                      <ScanLine className="size-4" aria-hidden />
                      Scan QR
                    </span>
                  ),
                },
                {
                  value: 'type',
                  label: (
                    <span className="flex items-center gap-2">
                      <Keyboard className="size-4" aria-hidden />
                      Type code
                    </span>
                  ),
                },
              ]}
            />
            {tab === 'scan' ? (
              <QrScanner
                paused={busy}
                onScan={(t) => void preview(t)}
                onTypeCode={() => {
                  setTab('type');
                  setFocusCode(true);
                }}
              />
            ) : (
              <form
                className="flex items-start gap-2"
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  void preview(code);
                }}
              >
                <Field
                  label="Coupon code"
                  required
                  error={fieldError ?? undefined}
                  className="min-w-0 flex-1"
                >
                  {(p) => (
                    <Input
                      icon={<Ticket />}
                      {...p}
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      autoCapitalize="characters"
                      autoComplete="off"
                      spellCheck={false}
                      autoCorrect="off"
                      autoFocus={focusCode}
                      placeholder="Type the 8-letter code"
                      className="h-14 font-mono text-xl tracking-[0.2em] uppercase placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:normal-case"
                      maxLength={64}
                    />
                  )}
                </Field>
                {/* Level with the input (label 20 px + 6 px gap), so an error under the input doesn't pull the button down. */}
                <Button type="submit" size="lg" className="mt-[1.625rem] h-14" loading={busy}>
                  Check
                </Button>
              </form>
            )}
          </>
        )}

        {stage.at === 'preview' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Badge
                tone={stage.preview.status === 'active' ? 'success' : 'danger'}
                className="self-start"
              >
                {stage.preview.status === 'active'
                  ? 'Valid coupon'
                  : stage.preview.status === 'redeemed'
                    ? 'Already used'
                    : 'Expired'}
              </Badge>
              <p className="text-2xl font-semibold">{stage.preview.offer.discountLabel}</p>
              <p className="text-base">{stage.preview.offer.title}</p>
            </div>
            <dl className="rounded-card bg-subtle grid grid-cols-2 gap-3 p-4 text-sm">
              <div>
                <dt className="text-muted text-sm">Customer</dt>
                <dd className="font-semibold">{stage.preview.customerFirstName ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-muted text-sm">Code</dt>
                <dd className="font-mono font-semibold tracking-wider">{stage.preview.code}</dd>
              </div>
              <div>
                <dt className="text-muted text-sm">Valid until</dt>
                <dd className="font-semibold">{date(stage.preview.expiresAt)}</dd>
              </div>
              {stage.preview.redeemedAt && (
                <div>
                  <dt className="text-muted text-sm">Used</dt>
                  <dd className="font-semibold">{dateTime(stage.preview.redeemedAt)}</dd>
                </div>
              )}
            </dl>
            {/* Only the counter knows the bill, so the shop checks it (30 Dec 2026). */}
            {!!stage.preview.offer.minBill && stage.preview.status === 'active' && (
              <Notice tone="warning" title={`Minimum bill ${rupees(stage.preview.offer.minBill)}`}>
                Check that the bill is {rupees(stage.preview.offer.minBill)} or more before you
                confirm.
              </Notice>
            )}
            {stage.preview.offer.terms && (
              <p className="text-muted text-sm">Terms: {stage.preview.offer.terms}</p>
            )}
            <div className="flex gap-3">
              <Button variant="outline" onClick={reset} disabled={busy}>
                Back
              </Button>
              {stage.preview.status === 'active' && (
                <Button
                  size="lg"
                  className="flex-1"
                  loading={busy}
                  onClick={() => void confirm(stage.code, stage.preview)}
                >
                  Confirm redeem
                </Button>
              )}
            </div>
          </div>
        )}

        {stage.at === 'done' && (
          // Announced: the Confirm button that had focus is gone.
          <div role="status" className="flex flex-col items-center gap-3 py-8 text-center">
            <CheckCircle2 className="text-success size-16" aria-hidden />
            <p className="text-2xl font-semibold">Redeemed</p>
            <p className="text-muted">
              {stage.preview.offer.discountLabel} for{' '}
              {stage.preview.customerFirstName ?? 'the customer'}. It can't be used again.
            </p>
            <Button size="lg" onClick={reset}>
              Redeem another
            </Button>
          </div>
        )}

        {stage.at === 'failed' && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <XCircle className="text-danger size-16" aria-hidden />
            <p className="text-xl font-semibold">Can't redeem this</p>
            <Notice tone="danger">{stage.message}</Notice>
            <Button size="lg" onClick={reset}>
              Try another code
            </Button>
          </div>
        )}
      </Card>

      {history}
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
