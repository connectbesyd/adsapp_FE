'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { BANNER_EDITABLE_STATUSES, BANNER_LIMITS, BANNER_SLOT_STATUSES, type BannerInput, type BannerState, bannerInputSchema, type OwnerBanner, type OwnerOffer } from '@adsapp/shared';
import { Button, Card, cn, ConfirmDialog, EmptyState, ErrorState, DateField, Field, Img, Notice, Select, Sheet, Skeleton } from '@adsapp/ui';
import { ChevronRight, MousePointerClick, Pencil, Plus } from 'lucide-react';
import { GalleryHorizontal, Store, Ticket } from '@/components/solid-icons';
import Link from 'next/link';
import { PackagesLink } from '@/components/web-only';
import { useCanBuy } from '@/lib/native';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { PageHeader } from '@/components/page-header';
import { date, plural } from '@/lib/format';
import { applyServerError } from '@/lib/forms';
import { useBannerActions, useShopBanners } from '@/queries/shop-extras';
import { useOwnerOffers } from '@/queries/shop';

/** Status pill of a banner (21 Dec 2026 design: a dot and a soft colour). */
const STATE: Record<BannerState, { label: string; pill: string; dot: string }> = {
  // Older banners only: since 18 Dec 2026 a banner goes live when saved.
  pending_review: { label: 'Waiting for review', pill: 'bg-warning-soft text-warning', dot: 'bg-warning' },
  active: { label: 'Showing now', pill: 'bg-success-soft text-success', dot: 'bg-success' },
  scheduled: { label: 'Starts later', pill: 'bg-primary-soft text-primary-ink', dot: 'bg-primary' },
  paused: { label: 'Paused by Adsapp', pill: 'bg-danger-soft text-danger', dot: 'bg-danger' },
  rejected: { label: 'Not approved', pill: 'bg-danger-soft text-danger', dot: 'bg-danger' },
  removed: { label: 'Removed', pill: 'bg-canvas text-muted', dot: 'bg-muted' },
  ended: { label: 'Ended', pill: 'bg-canvas text-muted', dot: 'bg-muted' },
};

/** Short label on a slot's picture. */
const SLOT_LABEL: Partial<Record<BannerState, string>> = {
  active: 'Live',
  scheduled: 'Starts later',
  paused: 'Paused',
  pending_review: 'Waiting',
};

function StatePill({ state, small }: { state: BannerState; small?: boolean }) {
  const s = STATE[state];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full font-semibold', small ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-sm', s.pill)}>
      <span aria-hidden className={cn('size-1.5 rounded-full', s.dot)} />
      {small ? (SLOT_LABEL[state] ?? s.label) : s.label}
    </span>
  );
}

/** Day number in India, for "Day 4 of 12". */
const istDay = (ms: number) => Math.floor((ms + 330 * 60_000) / 86_400_000);

/** A banner's slot while it is waiting, showing, starting later or paused, and not ended. */
const takesSlot = (b: OwnerBanner) =>
  (BANNER_SLOT_STATUSES as readonly string[]).includes(b.status) && b.state !== 'ended' && b.state !== 'removed';

/**
 * Area banners (S-24), 21 Dec 2026 design: the package's banner slots, a card per banner with
 * its run (day x of y) and the offer it opens, and "How banners work". Premium only; a new or
 * edited banner goes live at once (no review since 18 Dec 2026).
 */
export function BannersView() {
  const q = useShopBanners();
  const { end } = useBannerActions();
  const [editing, setEditing] = useState<OwnerBanner | 'new' | null>(null);
  const [ending, setEnding] = useState<OwnerBanner | null>(null);
  const [busy, setBusy] = useState(false);
  const canBuy = useCanBuy();

  const usage = q.data?.usage;
  const free = usage ? Math.max(0, usage.limit - usage.used) : 0;
  const canAdd = !!usage && usage.limit > 0 && free > 0;
  const newLabel = (
    <>
      New banner{usage && usage.limit > 0 && <span className="font-normal"> · {free === 0 ? 'all slots in use' : plural(free, 'slot') + ' free'}</span>}
    </>
  );

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader
        title="Area banners"
        subtitle="Be the first thing people near your shop see when they open Adsapp."
        actions={
          usage &&
          usage.limit > 0 && (
            <Button size="lg" className="hidden lg:inline-flex" leftIcon={<Plus className="size-5" />} disabled={!canAdd} onClick={() => setEditing('new')}>
              New banner
            </Button>
          )
        }
      />
      {q.isPending ? (
        <Skeleton className="h-40" />
      ) : q.isError ? (
        <Card>
          <ErrorState onRetry={() => void q.refetch()} />
        </Card>
      ) : (
        <>
          {q.data.usage.limit === 0 ? (
            <Notice tone="info" title={canBuy ? 'Area banners come with Premium packages' : 'Area banners are not in your package'} action={<PackagesLink className="font-semibold underline">See packages</PackagesLink>}>
              Your package has no banner slots. Banners you made before stay here{canBuy ? '; they show again when you are on Premium.' : '.'}
            </Notice>
          ) : (
            <Slots banners={q.data.banners.filter(takesSlot)} used={q.data.usage.used} limit={q.data.usage.limit} onAdd={() => setEditing('new')} />
          )}
          <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-4 sm:gap-5">
              {q.data.banners.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={<GalleryHorizontal className="size-6" />}
                    title="No banners yet"
                    body={q.data.usage.limit > 0 ? `Add a ${BANNER_LIMITS.WIDTH} × ${BANNER_LIMITS.HEIGHT} picture, pick an offer it opens and the dates it runs.` : undefined}
                  />
                </Card>
              ) : (
                q.data.banners.map((b) => <BannerCard key={b.id} banner={b} onEdit={() => setEditing(b)} onEnd={() => setEnding(b)} />)
              )}
            </div>
            <HowItWorks />
          </div>
          {/* Phones and tablets: the add button stays in reach, just above the bottom tabs. */}
          {q.data.usage.limit > 0 && (
            <div className="sticky bottom-[calc(4rem+1px+env(safe-area-inset-bottom)+0.75rem)] z-20 lg:hidden">
              <Button size="lg" className="w-full shadow-lg" leftIcon={<Plus className="size-5" />} disabled={!canAdd} onClick={() => setEditing('new')}>
                {newLabel}
              </Button>
            </div>
          )}
        </>
      )}
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'New banner' : 'Edit banner'} size="lg">
        {editing && <BannerForm banner={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </Sheet>
      <ConfirmDialog
        open={ending !== null}
        onClose={() => setEnding(null)}
        title="End this banner now?"
        body="It comes down at once and frees its slot. An ended banner can't be shown again."
        confirmLabel="End banner"
        tone="danger"
        loading={busy}
        onConfirm={() => {
          if (!ending) return;
          setBusy(true);
          end(ending.id)
            .then(() => {
              toast.success('Banner ended');
              setEnding(null);
            })
            .catch((e: unknown) => toast.error(errorMessage(e)))
            .finally(() => setBusy(false));
        }}
      />
    </div>
  );
}

/** "Your banner slots": a picture per banner in use, a dashed "Add banner" per free slot. */
function Slots({ banners, used, limit, onAdd }: { banners: OwnerBanner[]; used: number; limit: number; onAdd: () => void }) {
  const free = Math.max(0, limit - used);
  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-base font-bold sm:text-lg">Your banner slots</h2>
        <p className="text-muted text-sm">
          <span className="text-ink font-bold">
            {used} of {limit}
          </span>{' '}
          in use · {free} free
        </p>
      </div>
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {banners.slice(0, limit).map((b) => (
          <li key={b.id}>
            <a href={`#banner-${b.id}`} className="relative block overflow-hidden rounded-[10px] focus-visible:outline-2 sm:rounded-[12px]" aria-label={`${STATE[b.state].label}: ${b.offer?.title ?? 'opens your shop page'}`}>
              <Img src={b.image.sizes.sm ?? b.image.sizes.md} alt="" className="aspect-[8/3] w-full object-cover" />
              <span className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2">
                <span className="bg-surface inline-flex rounded-full">
                  <StatePill state={b.state} small />
                </span>
              </span>
            </a>
          </li>
        ))}
        {Array.from({ length: free }, (_, i) => (
          <li key={`free-${i}`}>
            <button
              type="button"
              onClick={onAdd}
              className="border-primary/30 bg-primary-soft/50 text-primary-ink hover:bg-primary-soft flex aspect-[8/3] w-full flex-col items-center justify-center gap-0.5 rounded-[10px] border-2 border-dashed text-xs font-semibold transition-colors sm:rounded-[12px] sm:text-sm"
            >
              <Plus className="size-4" aria-hidden />
              Add banner
            </button>
          </li>
        ))}
      </ul>
      <p className="text-muted text-sm">
        {free > 0
          ? `You can show ${plural(free, 'more banner')}: try one for a different offer or a festival.`
          : 'All slots are in use. End a banner to add another.'}
      </p>
    </Card>
  );
}

function BannerCard({ banner: b, onEdit, onEnd }: { banner: OwnerBanner; onEdit: () => void; onEnd: () => void }) {
  const editable = (BANNER_EDITABLE_STATUSES as readonly string[]).includes(b.status) && b.state !== 'ended';
  const canEnd = ['active', 'scheduled', 'paused', 'pending_review'].includes(b.state);
  const done = b.state === 'ended' || b.state === 'removed';
  const start = istDay(new Date(b.startsAt).getTime());
  const last = istDay(new Date(b.endsAt).getTime());
  // Today, read once when the card mounts (renders stay pure).
  const [now] = useState(() => istDay(Date.now()));
  const total = last - start + 1;
  const day = Math.min(total, Math.max(1, now - start + 1));
  const opens = (
    <>
      <span aria-hidden className="bg-accent flex size-10 shrink-0 items-center justify-center rounded-[10px] text-white">
        {b.offer ? <Ticket className="size-5" /> : <Store className="size-5" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-muted text-xs">Tapping the banner opens</span>
        <span className="truncate text-sm font-bold">{b.offer ? b.offer.title : 'Your shop page'}</span>
      </span>
    </>
  );
  return (
    <Card id={`banner-${b.id}`} className={cn('flex scroll-mt-28 flex-col overflow-hidden', done && 'opacity-75')}>
      <Img src={b.image.sizes.md} alt="" className="aspect-[8/3] w-full object-cover" />
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <StatePill state={b.state} />
          <span className="text-sm">
            {date(b.startsAt, false)} – {date(b.endsAt)}
          </span>
        </div>
        {b.state === 'active' && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted">
                Day {day} of {total}
              </span>
              <span className="font-bold">{total - day === 0 ? 'Last day' : `${plural(total - day, 'day')} left`}</span>
            </div>
            <div className="bg-canvas h-2 overflow-hidden rounded-full" role="progressbar" aria-valuenow={day} aria-valuemin={1} aria-valuemax={total} aria-label="Days shown">
              <div className="bg-success h-full rounded-full" style={{ width: `${(day / total) * 100}%` }} />
            </div>
          </div>
        )}
        {b.state === 'scheduled' && (
          <p className="text-muted text-sm">
            Starts {start - now === 1 ? 'tomorrow' : `in ${plural(start - now, 'day')}`} · runs {plural(total, 'day')}
          </p>
        )}
        {b.statusReason && <p className="text-danger text-sm">{b.statusReason}</p>}
        {b.offer ? (
          <Link href={`/shop/offers/${b.offer.id}`} className="bg-subtle hover:bg-canvas flex items-center gap-3 rounded-[12px] p-3 transition-colors">
            {opens}
            <ChevronRight className="text-muted size-5 shrink-0" aria-hidden />
          </Link>
        ) : (
          <div className="bg-subtle flex items-center gap-3 rounded-[12px] p-3">{opens}</div>
        )}
        {(editable || canEnd) && (
          <div className="grid grid-cols-2 gap-2">
            {editable && (
              <Button variant="soft" leftIcon={<Pencil className="size-4" />} onClick={onEdit} className={cn(!canEnd && 'col-span-2')}>
                Edit
              </Button>
            )}
            {canEnd && (
              <Button variant="danger-soft" onClick={onEnd} className={cn(!editable && 'col-span-2')}>
                End now
              </Button>
            )}
          </div>
        )}
        {editable && !done && <p className="text-muted text-xs">Changes show as soon as you save them.</p>}
      </div>
    </Card>
  );
}

/** Three steps and the states a banner goes through. No review step since 18 Dec 2026. */
function HowItWorks() {
  const steps = [
    { title: 'Add a wide picture', body: 'Pick dates and the offer it opens.', tone: 'bg-primary-soft text-primary-ink' },
    { title: 'It goes live', body: 'No waiting: it shows from your start date.', tone: 'bg-warning-soft text-warning' },
    { title: 'People near you see it', body: 'At the top of the app, between your dates.', tone: 'bg-success-soft text-success' },
  ];
  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-5 lg:sticky lg:top-[106px]">
      <h2 className="text-base font-bold sm:text-lg">How banners work</h2>
      <ol className="flex flex-col gap-3.5">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold', s.tone)}>
              {i + 1}
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-bold">{s.title}</span>
              <span className="text-muted text-sm">{s.body}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="border-line flex flex-wrap gap-2 border-t pt-3">
        {(['scheduled', 'active', 'ended'] as const).map((k) => (
          <span key={k} className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', STATE[k].pill)}>
            {STATE[k].label}
          </span>
        ))}
      </div>
    </Card>
  );
}

/** `<input type="date">` is an India date; the API takes ISO with an offset. */
const startIso = (d: string) => `${d}T00:00:00+05:30`;
const endIso = (d: string) => `${d}T23:59:59+05:30`;
const isoDay = (iso: string) => new Date(new Date(iso).getTime() + 330 * 60_000).toISOString().slice(0, 10);
const today = () => isoDay(new Date().toISOString());

interface Values {
  image: string;
  offerId: string;
  startsAt: string;
  endsAt: string;
}

function BannerForm({ banner, onDone }: { banner: OwnerBanner | null; onDone: () => void }) {
  const { upload, create, update } = useBannerActions();
  const offers = useOwnerOffers();
  const canBuy = useCanBuy();
  const [image, setImage] = useState<UploadedImage | null>(banner ? { key: banner.image.key, url: banner.image.sizes.md } : null);
  const form = useForm<Values>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: {
      image: banner?.image.key ?? '',
      offerId: banner?.offer?.id ?? '',
      startsAt: banner ? isoDay(banner.startsAt) : today(),
      endsAt: banner ? isoDay(banner.endsAt) : '',
    },
  });
  const { register, formState } = form;
  // Offers a banner can open: not ended or removed. The banner must end by the offer's end.
  const choices: OwnerOffer[] = (offers.data?.offers ?? []).filter((o) => ['live', 'scheduled', 'paused', 'draft'].includes(o.state));
  const [offerId, startsAt] = useWatch({ control: form.control, name: ['offerId', 'startsAt'] });
  const picked = choices.find((o) => o.id === offerId);

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit(async (v) => {
        const body: BannerInput = { image: image?.key ?? '', offerId: v.offerId || null, startsAt: startIso(v.startsAt), endsAt: v.endsAt ? endIso(v.endsAt) : '' };
        const check = bannerInputSchema.safeParse(body);
        if (!check.success) {
          for (const issue of check.error.issues) {
            const path = String(issue.path[0] ?? '');
            if (path === 'image' || path === 'startsAt' || path === 'endsAt' || path === 'offerId') form.setError(path as keyof Values, { message: path === 'image' ? 'Add the banner picture' : issue.message });
          }
          return;
        }
        try {
          if (banner) await update(banner.id, body);
          else await create(body);
          toast.success(new Date(body.startsAt) > new Date() ? 'Banner saved. It starts showing on its start date.' : 'Banner saved. It’s showing now.');
          onDone();
        } catch (e) {
          if (isApiError(e, 'PLAN_LIMIT_REACHED')) form.setError('root.server', { message: `All your banner slots are in use. End a banner first${canBuy ? ', or choose a package with more banners' : ''}.` });
          else applyServerError(form, e, { BANNER_STATE_INVALID: 'This banner can’t be edited any more.' });
        }
      })}
    >
      <ImageField
        label="Banner picture"
        hint={`${BANNER_LIMITS.WIDTH} × ${BANNER_LIMITS.HEIGHT} px works best. Keep words large and in the middle.`}
        aspect="banner"
        value={image}
        onChange={(x) => {
          setImage(x);
          form.setValue('image', x?.key ?? '');
          form.clearErrors('image');
        }}
        upload={upload}
        error={formState.errors.image?.message}
      />
      <Field label="When tapped, open" required error={formState.errors.offerId?.message} hint={picked ? `The banner must end by ${date(picked.validTo)}, when this offer ends.` : 'Your shop page, or one of your offers.'}>
        {(f) => (
          <Select icon={<MousePointerClick />} {...f} {...register('offerId')} disabled={offers.isPending}>
            <option value="">My shop page</option>
            {choices.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts" required error={formState.errors.startsAt?.message}>
          {(f) => <Controller control={form.control} name="startsAt" rules={{ required: 'Pick a start date' }} render={({ field }) => <DateField {...f} {...field} min={today()} />} />}
        </Field>
        <Field label="Ends" required error={formState.errors.endsAt?.message} hint={`At most ${BANNER_LIMITS.MAX_DAYS} days.`}>
          {(f) => <Controller control={form.control} name="endsAt" rules={{ required: 'Pick an end date' }} render={({ field }) => <DateField {...f} {...field} min={startsAt || today()} />} />}
        </Field>
      </div>
      <FormError errors={formState.errors} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={formState.isSubmitting}>
          {banner ? 'Save changes' : 'Publish banner'}
        </Button>
      </div>
    </form>
  );
}
