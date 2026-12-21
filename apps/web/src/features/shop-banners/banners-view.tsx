'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { BANNER_EDITABLE_STATUSES, BANNER_LIMITS, type BannerInput, type BannerState, bannerInputSchema, type OwnerBanner, type OwnerOffer } from '@adsapp/shared';
import { Badge, type BadgeTone, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, Img, Input, Notice, Select, Sheet, Skeleton, UsageMeter } from '@adsapp/ui';
import { GalleryHorizontal, Pencil, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { PageHeader } from '@/components/page-header';
import { date } from '@/lib/format';
import { applyServerError } from '@/lib/forms';
import { useBannerActions, useShopBanners } from '@/queries/shop-extras';
import { useOwnerOffers } from '@/queries/shop';

const STATE: Record<BannerState, { label: string; tone: BadgeTone }> = {
  // Older banners only: since 18 Dec 2026 a banner goes live when saved.
  pending_review: { label: 'Waiting for review', tone: 'warning' },
  active: { label: 'Showing', tone: 'success' },
  scheduled: { label: 'Starts later', tone: 'primary' },
  paused: { label: 'Paused by Adsapp', tone: 'danger' },
  rejected: { label: 'Not approved', tone: 'danger' },
  removed: { label: 'Removed', tone: 'neutral' },
  ended: { label: 'Ended', tone: 'neutral' },
};

/** Area banners (S-24): Premium only; a new or edited banner goes live at once (no review since 18 Dec 2026). */
export function BannersView() {
  const q = useShopBanners();
  const { end } = useBannerActions();
  const [editing, setEditing] = useState<OwnerBanner | 'new' | null>(null);
  const [ending, setEnding] = useState<OwnerBanner | null>(null);
  const [busy, setBusy] = useState(false);

  const usage = q.data?.usage;
  const full = usage ? usage.used >= usage.limit : true;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Area banners"
        subtitle="A wide picture at the top of the app for people near your shop. Adsapp checks each banner before it shows."
        actions={
          usage && usage.limit > 0 && (
            <Button leftIcon={<Plus className="size-4" />} disabled={full} onClick={() => setEditing('new')}>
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
            <Notice tone="info" title="Area banners come with Premium packages" action={<Link href="/shop/billing" className="font-semibold underline">See packages</Link>}>
              Your package has no banner slots. Banners you made before stay here; they show again when you are on Premium.
            </Notice>
          ) : (
            <Card className="p-4 sm:p-5">
              <UsageMeter label="Banner slots in use" used={q.data.usage.used} limit={q.data.usage.limit} />
              {full && <p className="text-muted mt-2 text-sm">All slots are in use. End a banner to add another.</p>}
            </Card>
          )}
          {q.data.banners.length === 0 ? (
            <Card>
              <EmptyState icon={<GalleryHorizontal className="size-6" />} title="No banners yet" body={q.data.usage.limit > 0 ? 'Add a 1600 × 600 picture, pick an offer it opens and the dates it runs.' : undefined} />
            </Card>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {q.data.banners.map((b) => {
                const editable = (BANNER_EDITABLE_STATUSES as readonly string[]).includes(b.status) && b.state !== 'ended';
                return (
                  <li key={b.id}>
                    <Card className="flex h-full flex-col overflow-hidden">
                      <Img src={b.image.sizes.md} alt="" className="aspect-[8/3] w-full object-cover" />
                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={STATE[b.state].tone}>{STATE[b.state].label}</Badge>
                          <span className="text-muted text-sm">
                            {date(b.startsAt, false)} – {date(b.endsAt)}
                          </span>
                        </div>
                        <p className="text-sm">{b.offer ? <>Opens the offer “{b.offer.title}”</> : 'Opens your shop page'}</p>
                        {b.statusReason && <p className="text-danger text-sm">{b.statusReason}</p>}
                        {(editable || b.state === 'active' || b.state === 'scheduled' || b.state === 'paused' || b.state === 'pending_review') && (
                          <div className="mt-auto flex flex-wrap gap-2 pt-1">
                            {editable && (
                              <Button size="sm" variant="outline" leftIcon={<Pencil className="size-3.5" />} onClick={() => setEditing(b)}>
                                Edit
                              </Button>
                            )}
                            {b.state !== 'rejected' && (
                              <Button size="sm" variant="ghost" onClick={() => setEnding(b)}>
                                End now
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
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
          if (isApiError(e, 'PLAN_LIMIT_REACHED')) form.setError('root.server', { message: 'All your banner slots are in use. End a banner first, or choose a package with more banners.' });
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
      <Field label="When tapped, open" error={formState.errors.offerId?.message} hint={picked ? `The banner must end by ${date(picked.validTo)}, when this offer ends.` : 'Your shop page, or one of your offers.'}>
        {(f) => (
          <Select {...f} {...register('offerId')} disabled={offers.isPending}>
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
        <Field label="Starts" error={formState.errors.startsAt?.message}>
          {(f) => <Input {...f} type="date" min={today()} {...register('startsAt', { required: 'Pick a start date' })} />}
        </Field>
        <Field label="Ends" error={formState.errors.endsAt?.message} hint={`At most ${BANNER_LIMITS.MAX_DAYS} days.`}>
          {(f) => <Input {...f} type="date" min={startsAt || today()} {...register('endsAt', { required: 'Pick an end date' })} />}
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
