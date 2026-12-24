'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type Redemption, type RedeemPreview, normalizeCouponCode } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, Field, Input, Notice, Segmented } from '@adsapp/ui';
import { CheckCircle2, Keyboard, ScanLine, XCircle } from 'lucide-react';
import { Ticket } from '@/components/solid-icons';
import { type FormEvent, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { date, dateTime, time } from '@/lib/format';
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
 * "Type code" tabs, today's count at the top right, recent redemptions grouped by day
 * beside it on laptops and under it on phones (edge to edge there, like every card).
 */
export function RedeemView({
  recent,
  todayCount,
  onPreview,
  onRedeem,
}: {
  recent: Redemption[];
  /** Every redemption since India midnight, from the server. */
  todayCount?: number;
  onPreview: (code: string) => Promise<RedeemPreview>;
  onRedeem: (code: string) => Promise<void>;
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
        subtitle="Scan the customer's QR or type their code."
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
      <div className="grid items-start gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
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

        <RecentList recent={recent} />
      </div>
    </div>
  );
}

/** How many rows show before "See all" opens the rest of the last 20. */
const SHORT = 5;

const istDate = (iso: string | number) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

/** "Today", "Yesterday" or the date, in India time. */
function dayLabel(iso: string): string {
  const day = istDate(iso);
  if (day === istDate(Date.now())) return 'Today';
  if (day === istDate(Date.now() - 86_400_000)) return 'Yesterday';
  return date(iso, false);
}

/** The last 20 redemptions (server), grouped by day; five until "See all". */
function RecentList({ recent }: { recent: Redemption[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? recent : recent.slice(0, SHORT);
  const groups: { label: string; rows: Redemption[] }[] = [];
  for (const r of shown) {
    const label = dayLabel(r.redeemedAt);
    const last = groups.at(-1);
    if (last?.label === label) last.rows.push(r);
    else groups.push({ label, rows: [r] });
  }

  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-ink text-base font-semibold">Recent redemptions</h2>
        {recent.length > SHORT && (
          <button
            type="button"
            onClick={() => setAll(!all)}
            className="text-primary-ink -my-2 h-11 text-sm font-semibold underline-offset-2 hover:underline"
          >
            {all ? 'Show less' : 'See all'}
          </button>
        )}
      </div>
      {recent.length === 0 ? (
        <p className="text-muted py-6 text-center text-sm">None yet. Redeemed coupons show here.</p>
      ) : (
        groups.map((g) => (
          <section key={g.label} className="flex flex-col">
            <h3 className="text-muted text-xs font-semibold tracking-wide uppercase">{g.label}</h3>
            <ul className="divide-line flex flex-col divide-y">
              {g.rows.map((r) => (
                <li key={r.claimId} className="flex gap-3 py-3">
                  <Avatar name={r.customerFirstName ?? '?'} size="md" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <p className="text-ink truncate font-semibold">
                        {r.customerFirstName ?? 'A customer'}
                      </p>
                      <Badge tone="primary" className="shrink-0 uppercase">
                        {r.discountLabel}
                      </Badge>
                      <span className="text-muted ml-auto shrink-0 text-sm">
                        {time(r.redeemedAt)}
                      </span>
                    </div>
                    <p className="text-ink truncate text-sm">{r.offerTitle}</p>
                    {/* No "by —" when the server has no name for who confirmed it (test report T-11, UX P1-8). */}
                    {r.redeemedBy && (
                      <p className="text-muted truncate text-xs">Redeemed by {r.redeemedBy}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </Card>
  );
}

function failText(e: unknown): string {
  if (isApiError(e, 'ALREADY_REDEEMED')) {
    const at = e.detail<string>('redeemedAt');
    return at ? `This coupon was already redeemed on ${dateTime(at)}.` : errorMessage(e);
  }
  return errorMessage(e);
}
