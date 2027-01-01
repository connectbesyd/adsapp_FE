'use client';

import {
  couponInputSchema,
  type CouponDesign,
  type CouponInput,
  discountLabel,
  type DiscountType,
  type Item,
  offerInputSchema,
  type OfferInput,
  type OwnerOffer,
} from '@adsapp/shared';
import {
  Button,
  Card,
  cn,
  DateChoice,
  DateTimeField,
  Field,
  FieldError,
  FieldLabel,
  Input,
  Notice,
  PrefixInput,
  Segmented,
  StickyActionBar,
  SuffixInput,
  Textarea,
  TimeSelect,
} from '@adsapp/ui';
import { isApiError } from '@adsapp/api';
import { Check, Minus, Percent, Plus } from 'lucide-react';
import { CalendarDays, Gift, Lock, ShoppingBag } from '@/components/solid-icons';
import { type BaseSyntheticEvent, type ReactNode, useState } from 'react';
import { ItemsFold } from './items-fold';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { CouponArt } from '@/features/coupons/coupon-art';
import { CouponDesignPicker } from '@/features/coupons/design-picker';
import { onBillsAbove } from '@/features/coupons/min-bill';
import { applyServerError } from '@/lib/forms';
import { useUnsavedChangesWarning } from '@/lib/use-unsaved-changes';
import { endAfter, type OfferSave, toIso, toLocal } from './offer-form';

const PERCENTS = [5, 10, 15, 20, 25, 50];
const AMOUNTS = [50, 100, 200, 500];
const MIN_BILLS = [0, 499, 999, 1999];
const RUNS = [
  { days: 3, label: '3 days' },
  { days: 7, label: '1 week' },
  { days: 14, label: '2 weeks' },
] as const;
const COUNTS = [50, 100, 250, 500];
const COUNT_MAX = 100_000;

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const nowLocal = () => toLocal(new Date().toISOString());

/** "Sun, 27 Dec" for an India-time `YYYY-MM-DDTHH:mm`. */
function dayOnly(local: string): string {
  return new Date(toIso(local)).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

/** "Sun, 27 Dec, 11:59 PM". */
function whenLabel(local: string): string {
  const d = new Date(toIso(local));
  const day = dayOnly(local);
  const time = d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  });
  return `${day}, ${time.toUpperCase()}`;
}

interface FormValues {
  title: string;
  discountType: DiscountType;
  discountValue: string;
  buyQty: string;
  getQty: string;
  /** Rupees; '0' = no minimum. Saved with the coupon, and part of the automatic title. */
  minBill: string;
  terms: string;
  validFrom: string;
  validTo: string;
  itemIds: string[];
  totalLimit: string;
  couponDesign: CouponDesign;
}

/** The title a coupon gets when the owner leaves it empty: "₹100 off on bills above ₹999". */
function autoTitleOf(v: {
  discountType: DiscountType;
  /** Percent, or rupees off. */
  value: number | null;
  buyQty: number | null;
  getQty: number | null;
  /** Rupees. */
  bill: number;
}): string {
  const base =
    v.discountType === 'percent' && v.value != null
      ? `${v.value}% off`
      : v.discountType === 'flat' && v.value != null
        ? `${rupees(v.value)} off`
        : v.discountType === 'buy_x_get_y' && v.buyQty != null && v.getQty != null
          ? `Buy ${v.buyQty} get ${v.getQty} free`
          : v.discountType === 'free_item'
            ? 'A free gift'
            : '';
  return base && v.bill ? `${base} ${onBillsAbove(Math.round(v.bill * 100))}` : base;
}

/**
 * New or edit coupon-only post (S-09, `kind = coupon`), to the owner's design (21 Dec 2026):
 * a live preview with the card designs beside "1 · The offer" (discount type, amount, minimum
 * bill, optional title), then "2 · When it runs", "3 · How many coupons", "4 · Items" and terms,
 * with a bar that sums it up. Edge to edge on phones like every card. Checked with the API's
 * own schemas; the server decides (limits, locked terms).
 */
export function CouponForm({
  offer,
  items,
  itemsEnabled,
  onSave,
}: {
  offer: OwnerOffer | null;
  items: Item[];
  itemsEnabled: boolean;
  /** `publish` = save then publish. */
  onSave: (v: OfferSave, publish: boolean) => Promise<void>;
}) {
  const locked = offer?.locked ?? false;
  const startValidTo = toLocal(offer?.validTo);
  const startValidFrom = toLocal(offer?.validFrom);
  // A new coupon starts now and runs a week; an edit keeps its own dates.
  const [startNow, setStartNow] = useState(!offer);
  const [runs, setRuns] = useState<number | 'pick'>(
    !offer
      ? 7
      : (RUNS.find((r) => endAfter(startValidFrom, r.days) === startValidTo)?.days ?? 'pick'),
  );
  const [termsOpen, setTermsOpen] = useState(!!offer?.terms);
  const value = offer?.discountValue;
  const shownValue =
    value == null ? '' : offer?.discountType === 'flat' ? String(value / 100) : String(value);
  const presets = offer?.discountType === 'flat' ? AMOUNTS : PERCENTS;
  const [otherValue, setOtherValue] = useState(
    shownValue !== '' && !presets.includes(Number(shownValue)),
  );
  const startBill = (offer?.minBill ?? 0) / 100;
  const [otherBill, setOtherBill] = useState(!MIN_BILLS.includes(startBill));
  // A title the form wrote itself shows as empty, so it follows a new discount or minimum bill.
  const ownTitle =
    offer &&
    offer.title !==
      autoTitleOf({
        discountType: offer.discountType,
        value: shownValue === '' ? null : Number(shownValue),
        buyQty: offer.buyQty,
        getQty: offer.getQty,
        bill: startBill,
      })
      ? offer.title
      : '';

  const form = useForm<FormValues>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: {
      title: ownTitle,
      discountType: offer?.discountType ?? 'percent',
      discountValue: offer ? shownValue : '15',
      buyQty: String(offer?.buyQty ?? ''),
      getQty: String(offer?.getQty ?? ''),
      minBill: String(startBill),
      terms: offer?.terms ?? '',
      validFrom: startValidFrom,
      validTo: startValidTo,
      itemIds: offer?.items.map((i) => i.id) ?? [],
      totalLimit: String(offer?.coupon?.totalLimit ?? 100),
      couponDesign: offer?.couponDesign ?? 'classic',
    },
  });
  const { register, handleSubmit, formState, setValue, setError, control } = form;
  useUnsavedChangesWarning(formState.isDirty);
  const [
    type,
    couponDesign,
    title,
    discountValue,
    buyQty,
    getQty,
    minBill,
    validFrom,
    validTo,
    totalLimit,
    itemIds,
  ] = useWatch({
    control,
    name: [
      'discountType',
      'couponDesign',
      'title',
      'discountValue',
      'buyQty',
      'getQty',
      'minBill',
      'validFrom',
      'validTo',
      'totalLimit',
      'itemIds',
    ],
  });
  const set = (name: keyof FormValues, v: string) => setValue(name, v, { shouldDirty: true });

  const num = (s: string) => (s.trim() === '' ? null : Number(s));
  const needsValue = type === 'percent' || type === 'flat';
  const label =
    needsValue && num(discountValue) == null
      ? 'Your discount'
      : discountLabel({
          discountType: type,
          discountValue:
            type === 'flat' ? Math.round((num(discountValue) ?? 0) * 100) : num(discountValue),
          buyQty: num(buyQty),
          getQty: num(getQty),
        });
  const bill = Number(minBill) || 0;
  const autoTitle = autoTitleOf({
    discountType: type,
    value: num(discountValue),
    buyQty: num(buyQty),
    getQty: num(getQty),
    bill,
  });

  // The dates as they will be sent: "Right away" = now, a run length = that many days, until 11:59 PM.
  const from = startNow ? nowLocal() : validFrom;
  const runBase = startNow ? '' : validFrom;
  const to = runs === 'pick' ? validTo : endAfter(runBase, runs);
  const fromToday = from.slice(0, 10) === nowLocal().slice(0, 10);

  function build(v: FormValues): OfferSave | null {
    const body: OfferInput = {
      kind: 'coupon',
      couponDesign: v.couponDesign,
      title: v.title.trim() || autoTitle,
      images: [],
      discountType: v.discountType,
      discountValue:
        v.discountType === 'flat'
          ? num(v.discountValue) == null
            ? null
            : Math.round(num(v.discountValue)! * 100)
          : v.discountType === 'percent'
            ? num(v.discountValue)
            : null,
      buyQty: v.discountType === 'buy_x_get_y' ? num(v.buyQty) : null,
      getQty: v.discountType === 'buy_x_get_y' ? num(v.getQty) : null,
      minBill: num(v.minBill) ? Math.round(num(v.minBill)! * 100) : null,
      terms: v.terms || null,
      // An edit that didn't touch the dates sends them unchanged (locked coupons can't move them).
      validFrom: toIso(locked ? startValidFrom : from),
      validTo: toIso(locked ? startValidTo : to),
      itemIds: itemsEnabled ? v.itemIds : [],
    };
    let ok = true;
    const r = offerInputSchema.safeParse(body);
    if (!r.success) {
      ok = false;
      for (const i of r.error.issues) {
        const path = String(i.path[0] ?? 'root');
        const field = (
          path === 'getQty' ? 'buyQty' : path === 'images' ? 'root.server' : path
        ) as keyof FormValues;
        setError(field in v ? field : 'root.server', {
          message: path === 'title' ? 'Pick a discount, or type a title' : i.message,
        });
      }
    }
    if (otherBill && !num(v.minBill)) {
      ok = false;
      setError('minBill', { message: 'Enter the minimum bill, or pick “No minimum”' });
    }
    const coupon: CouponInput = { totalLimit: Number(v.totalLimit) };
    if (!couponInputSchema.safeParse(coupon).success) {
      ok = false;
      setError('totalLimit', { message: 'Enter how many coupons (1 to 1,00,000)' });
    }
    return ok ? { offer: body, coupon } : null;
  }

  // Some issues land on values that aren't inputs (discountType, couponDesign, itemIds.N);
  // such an error would block handleSubmit until cleared, so every submit starts clean.
  const submit = (publish: boolean) => (e?: BaseSyntheticEvent) => {
    form.clearErrors();
    return handleSubmit(async (v) => {
      const built = build(v);
      if (!built) return;
      try {
        await onSave(built, publish);
      } catch (err) {
        if (isApiError(err, 'COUPON_REQUIRED'))
          return setError('totalLimit', { message: 'Enter how many coupons to give' });
        applyServerError(form, err, {
          OFFER_LOCKED:
            'Someone claimed this coupon, so the discount, minimum bill, terms and dates are locked. You can still raise the coupon limit.',
        });
      }
    })(e);
  };

  const count = Number(totalLimit) || 0;
  const minCount = Math.max(1, offer?.coupon?.claimedCount ?? 1);
  const step = (d: number) =>
    set('totalLimit', String(Math.min(COUNT_MAX, Math.max(minCount, count + d))));
  const valuePresets = type === 'flat' ? AMOUNTS : PERCENTS;

  return (
    <form noValidate onSubmit={submit(false)} className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title={offer ? 'Edit coupon' : 'New coupon'}
        back={{ href: '/shop/offers', label: 'Back to offers' }}
      />
      {locked && (
        <Notice
          tone="warning"
          icon={<Lock className="size-5" />}
          title="Coupon claimed — terms are locked"
        >
          The discount, minimum bill, terms and dates can't change now. You can still edit the title
          and raise the coupon limit.
        </Notice>
      )}

      <div className="grid items-start gap-4 sm:gap-6 md:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="flex min-w-0 flex-col gap-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Live preview</h2>
            <span className="text-success inline-flex items-center gap-1.5 text-xs font-semibold">
              <span className="size-1.5 rounded-full bg-current" aria-hidden />
              Updates live
            </span>
          </div>
          <CouponArt
            design={couponDesign}
            discountLabel={label}
            title={title.trim() || autoTitle || 'Your coupon title'}
          />
          <p className="text-muted text-xs">
            Customers see this card and scratch it to get their code.
          </p>
          <CouponDesignPicker
            value={couponDesign}
            onChange={(d) => setValue('couponDesign', d, { shouldDirty: true })}
            discountLabel={label}
          />
        </Card>

        <Section n={1} title="The offer">
          <Group label="Discount type" required>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ['percent', '% off'],
                  ['flat', '₹ off'],
                  ['buy_x_get_y', 'Buy X get Y'],
                  ['free_item', 'Free item'],
                ] as const
              ).map(([t, text]) => (
                <Option
                  key={t}
                  on={type === t}
                  disabled={locked}
                  onClick={() => {
                    if (t === type) return;
                    setValue('discountType', t, { shouldDirty: true });
                    // Each kind starts from its usual value.
                    set('discountValue', t === 'percent' ? '15' : t === 'flat' ? '100' : '');
                    setOtherValue(false);
                  }}
                >
                  {text}
                </Option>
              ))}
            </div>
          </Group>

          {needsValue && (
            <Group
              label={type === 'percent' ? 'Percent off' : 'Amount off'}
              required
              error={formState.errors.discountValue?.message}
            >
              <div className="flex flex-wrap gap-2">
                {valuePresets.map((v) => (
                  <Pill
                    key={v}
                    on={!otherValue && Number(discountValue) === v}
                    disabled={locked}
                    onClick={() => {
                      setOtherValue(false);
                      set('discountValue', String(v));
                    }}
                  >
                    {type === 'percent' ? `${v}%` : rupees(v)}
                  </Pill>
                ))}
                <Pill on={otherValue} disabled={locked} onClick={() => setOtherValue(true)}>
                  Other…
                </Pill>
              </div>
              {otherValue &&
                (type === 'percent' ? (
                  <SuffixInput
                    icon={<Percent />}
                    suffix="%"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={100}
                    aria-label="Percent off"
                    className="max-w-40"
                    disabled={locked}
                    autoFocus
                    {...register('discountValue')}
                  />
                ) : (
                  <PrefixInput
                    prefix="₹"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    aria-label="Amount off"
                    className="max-w-40"
                    disabled={locked}
                    autoFocus
                    {...register('discountValue')}
                  />
                ))}
            </Group>
          )}
          {type === 'buy_x_get_y' && (
            <div className="grid max-w-sm grid-cols-2 gap-3">
              <Field label="Buy" required error={formState.errors.buyQty?.message}>
                {(p) => (
                  <Input
                    icon={<ShoppingBag />}
                    {...p}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={99}
                    disabled={locked}
                    {...register('buyQty')}
                  />
                )}
              </Field>
              <Field label="Get free" required>
                {(p) => (
                  <Input
                    icon={<Gift />}
                    {...p}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={99}
                    disabled={locked}
                    {...register('getQty')}
                  />
                )}
              </Field>
            </div>
          )}
          {type === 'free_item' && (
            <p className="text-muted text-sm">
              Say what's free in the title, e.g. “Free bangle box on ₹500”.
            </p>
          )}

          <Group label="Minimum bill" required error={formState.errors.minBill?.message}>
            <div className="flex flex-wrap gap-2">
              {MIN_BILLS.map((b) => (
                <Pill
                  key={b}
                  on={!otherBill && bill === b}
                  disabled={locked}
                  onClick={() => {
                    setOtherBill(false);
                    set('minBill', String(b));
                    form.clearErrors('minBill');
                  }}
                >
                  {b ? rupees(b) : 'No minimum'}
                </Pill>
              ))}
              <Pill
                on={otherBill}
                disabled={locked}
                onClick={() => {
                  if (otherBill) return;
                  setOtherBill(true);
                  if (!bill) set('minBill', '');
                }}
              >
                Other…
              </Pill>
            </div>
            {otherBill && (
              <PrefixInput
                prefix="₹"
                type="number"
                inputMode="decimal"
                min={1}
                aria-label="Minimum bill"
                aria-invalid={!!formState.errors.minBill}
                className="max-w-40"
                disabled={locked}
                autoFocus={!startBill}
                {...register('minBill')}
              />
            )}
            {bill > 0 && (
              <p className="text-muted text-xs font-medium">
                An online order under {rupees(bill)} can't use this coupon. At your counter, Redeem
                reminds you to check the bill.
              </p>
            )}
          </Group>

          <Field
            label="Title"
            optional
            hint={
              title.trim()
                ? bill
                  ? `Customers also see “Minimum bill ${rupees(bill)}”.`
                  : undefined
                : autoTitle
                  ? `Leave empty and we'll use “${autoTitle}”.`
                  : undefined
            }
            error={formState.errors.title?.message}
          >
            {(p) => (
              <Input
                {...p}
                maxLength={100}
                placeholder={autoTitle || 'e.g. ₹100 off on bills above ₹999'}
                {...register('title')}
              />
            )}
          </Field>
        </Section>
      </div>

      <Section n={2} title="When it runs">
        <Group label="Starts" required>
          <Segmented
            label="Starts"
            value={startNow ? 'now' : 'later'}
            onChange={(v) => {
              if (locked) return;
              setStartNow(v === 'now');
              if (v === 'later' && !validFrom) set('validFrom', nowLocal());
            }}
            className="grid w-full max-w-sm grid-cols-2"
            options={[
              { value: 'now', label: 'Right away' },
              { value: 'later', label: 'Schedule' },
            ]}
          />
          {!startNow && (
            <Controller
              control={control}
              name="validFrom"
              render={({ field }) => (
                <DateTimeField
                  {...field}
                  timeLabel="Start time"
                  disabled={locked}
                  className="max-w-sm"
                />
              )}
            />
          )}
          {formState.errors.validFrom && (
            <FieldError>{formState.errors.validFrom.message}</FieldError>
          )}
        </Group>
        <Group label="Runs for" required error={formState.errors.validTo?.message}>
          <DateChoice
            aria-label="Runs for"
            presets={RUNS.map((r) => ({
              label: r.label,
              value: endAfter(runBase, r.days).slice(0, 10),
            }))}
            value={to ? to.slice(0, 10) : ''}
            min={(from || nowLocal()).slice(0, 10)}
            disabled={locked}
            onChange={(d) => {
              const r = RUNS.find((x) => endAfter(runBase, x.days).slice(0, 10) === d);
              if (r) return setRuns(r.days);
              set(
                'validTo',
                `${d}T${(runs === 'pick' && validTo ? validTo.slice(11, 16) : '') || '23:59'}`,
              );
              setRuns('pick');
            }}
          >
            {runs === 'pick' && validTo && (
              <div className="flex items-center gap-3">
                <span className="text-muted shrink-0 text-sm font-semibold">Ends at</span>
                <div className="w-40">
                  <TimeSelect
                    aria-label="End time"
                    endOfDay
                    disabled={locked}
                    value={validTo.slice(11, 16)}
                    onChange={(t) => set('validTo', `${validTo.slice(0, 10)}T${t}`)}
                  />
                </div>
              </div>
            )}
          </DateChoice>
        </Group>
        {from && to && (
          <p className="rounded-control bg-subtle text-muted flex items-start gap-2 px-3 py-2.5 text-sm">
            <CalendarDays className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Customers can claim and use it{' '}
              <span className="text-ink font-semibold">
                {fromToday ? 'from today' : `from ${whenLabel(from)}`}
              </span>{' '}
              till <span className="text-ink font-semibold">{whenLabel(to)}</span>.
            </span>
          </p>
        )}
      </Section>

      <Section n={3} title="How many coupons">
        <div className="flex flex-wrap items-center gap-3">
          <div className="border-field rounded-field focus-within:border-primary focus-within:ring-primary/15 flex h-13 items-center overflow-hidden border focus-within:ring-4">
            <button
              type="button"
              aria-label="10 fewer"
              onClick={() => step(-10)}
              className="bg-subtle hover:bg-canvas-hover border-field flex h-full w-13 items-center justify-center border-r"
            >
              <Minus className="size-5" aria-hidden />
            </button>
            <input
              type="number"
              inputMode="numeric"
              aria-label="How many coupons"
              min={minCount}
              max={COUNT_MAX}
              className="h-full w-24 bg-transparent text-center text-lg font-bold tabular-nums focus:outline-none"
              {...register('totalLimit')}
            />
            <button
              type="button"
              aria-label="10 more"
              onClick={() => step(10)}
              className="bg-subtle hover:bg-canvas-hover border-field flex h-full w-13 items-center justify-center border-l"
            >
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {COUNTS.filter((c) => c >= minCount).map((c) => (
              <Pill key={c} on={count === c} onClick={() => set('totalLimit', String(c))}>
                {c}
              </Pill>
            ))}
          </div>
        </div>
        {formState.errors.totalLimit ? (
          <FieldError>{formState.errors.totalLimit.message}</FieldError>
        ) : (
          <p className="text-muted text-xs font-medium">
            {offer?.coupon ? `${offer.coupon.claimedCount} claimed so far. ` : ''}
            One coupon per customer. They claim it in the app, scratch to see the code and show it
            at your counter.
          </p>
        )}
      </Section>

      {itemsEnabled && items.length > 0 && (
        <Card className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
          <ItemsFold
            heading={
              <>
                <span>
                  <span className="text-primary">4</span> · Items
                </span>
                <span className="bg-canvas text-muted rounded-md px-1.5 py-px text-[11px] font-semibold">
                  Optional
                </span>
              </>
            }
            note="Leave empty for the whole bill"
            chosen={itemIds.length}
          >
            <div className="flex flex-wrap gap-2">
              {items.map((i) => {
                const on = itemIds.includes(i.id);
                return (
                  <label
                    key={i.id}
                    className={cn(
                      'has-focus-visible:ring-primary/40 flex min-h-11 cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-4 pl-2 text-sm font-medium transition-colors has-focus-visible:ring-2',
                      on
                        ? 'border-primary bg-primary-soft text-primary-ink'
                        : 'border-field bg-surface text-ink hover:bg-subtle',
                    )}
                  >
                    <input
                      type="checkbox"
                      value={i.id}
                      className="sr-only"
                      {...register('itemIds')}
                    />
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-full',
                        on ? 'bg-primary text-white' : 'bg-subtle',
                      )}
                      aria-hidden
                    >
                      {on && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="line-clamp-1 break-all">
                      {i.name}
                      {i.isHidden && <span className="text-muted"> · hidden</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </ItemsFold>
        </Card>
      )}

      <Card className="flex flex-col gap-3 p-4 sm:p-5">
        {termsOpen ? (
          <Field label="Terms" optional error={formState.errors.terms?.message}>
            {(p) => (
              <Textarea
                {...p}
                rows={3}
                maxLength={1000}
                disabled={locked}
                autoFocus={!offer?.terms}
                {...register('terms')}
              />
            )}
          </Field>
        ) : (
          <button
            type="button"
            onClick={() => setTermsOpen(true)}
            disabled={locked}
            className="text-primary-ink inline-flex h-11 items-center gap-2 self-start text-sm font-semibold disabled:opacity-60"
          >
            <Plus className="size-4" aria-hidden />
            Add terms{' '}
            <span className="bg-canvas text-muted rounded-md px-1.5 py-px text-[11px] font-semibold">
              Optional
            </span>
          </button>
        )}
      </Card>

      <FormError errors={formState.errors} />
      {/* Sits on the dashboard's phone nav (4rem + the home-indicator inset), not under it. */}
      <StickyActionBar className="bottom-[calc(4rem+env(safe-area-inset-bottom))] items-center pb-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-ink truncate text-sm font-semibold">
            {count.toLocaleString('en-IN')} {count === 1 ? 'coupon' : 'coupons'} · {label}
          </p>
          {to && <p className="text-muted truncate text-xs">Till {dayOnly(to)}</p>}
        </div>
        <Button type="submit" variant="outline" loading={formState.isSubmitting}>
          {offer && offer.state !== 'draft' ? 'Save changes' : 'Save draft'}
        </Button>
        {(!offer || offer.state === 'draft' || (offer.state === 'paused' && !offer.suspended)) && (
          <Button loading={formState.isSubmitting} onClick={() => void submit(true)()}>
            Publish
          </Button>
        )}
      </StickyActionBar>
    </form>
  );
}

/** A numbered card: "1 · The offer". */
function Section({
  n,
  title,
  note,
  optional,
  children,
}: {
  n: number;
  title: string;
  note?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <Card className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-ink flex items-center gap-2 text-[17px] font-extrabold">
          <span>
            <span className="text-primary">{n}</span> · {title}
          </span>
          {optional && (
            <span className="bg-canvas text-muted rounded-md px-1.5 py-px text-[11px] font-semibold">
              Optional
            </span>
          )}
        </h2>
        {note && <span className="text-muted text-xs">{note}</span>}
      </div>
      {children}
    </Card>
  );
}

function Group({
  label,
  error,
  children,
  required,
}: {
  label: string;
  error?: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={label}>
      <FieldLabel required={required}>{label}</FieldLabel>
      {children}
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

/** A square-ish choice (discount type). */
function Option({
  on,
  disabled,
  onClick,
  children,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'rounded-field h-12 border px-3 text-sm font-bold transition-[border-color,background-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-60',
        on
          ? 'border-primary bg-primary-soft text-primary-ink ring-primary ring-1'
          : 'border-field bg-surface text-ink hover:bg-subtle',
      )}
    >
      {children}
    </button>
  );
}

/** A round choice (amounts, minimum bill, run length, counts). */
function Pill({
  on,
  disabled,
  onClick,
  children,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'h-9 min-w-12 rounded-full border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:h-11',
        on
          ? 'border-primary bg-primary-soft text-primary-ink'
          : 'border-field bg-surface text-ink hover:bg-subtle',
      )}
    >
      {children}
    </button>
  );
}
