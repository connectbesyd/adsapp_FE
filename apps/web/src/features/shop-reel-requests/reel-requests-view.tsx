'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { REEL_REQUEST_LIMITS, type ReelRequestInput, reelRequestInputSchema, type ShopReelRequest } from '@adsapp/shared';
import { addDays, Badge, type BadgeTone, Button, Card, Chip, ConfirmDialog, DateChoice, EmptyState, ErrorState, Field, FieldError, FieldLabel, Img, Input, Notice, Sheet, Skeleton, Textarea } from '@adsapp/ui';
import { Pencil, Plus } from 'lucide-react';
import { Clapperboard, Gift, Megaphone } from '@/components/solid-icons';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { PhotoGrid, type UploadedImage } from '@/components/image-field';
import { PageHeader } from '@/components/page-header';
import { date } from '@/lib/format';
import { applyServerError } from '@/lib/forms';
import { useCategories } from '@/queries/browse';
import { useReelRequestActions, useShopReelRequests } from '@/queries/shop-extras';

const STATE: Record<ShopReelRequest['state'], { label: string; tone: BadgeTone }> = {
  open: { label: 'Open', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
  ended: { label: 'Ended', tone: 'neutral' },
  removed: { label: 'Removed by Adsapp', tone: 'danger' },
};

/**
 * Reel requests (CR-12 – CR-14): the owner asks local creators for an ad
 * reel. Only approved creators near the shop see it and call or WhatsApp the
 * shop's public numbers; Adsapp takes no part in the deal.
 */
export function ReelRequestsView() {
  const q = useShopReelRequests();
  const { close, remove } = useReelRequestActions();
  const [editing, setEditing] = useState<ShopReelRequest | 'new' | null>(null);
  const [confirm, setConfirm] = useState<{ r: ShopReelRequest; what: 'close' | 'delete' } | null>(null);
  const [busy, setBusy] = useState(false);
  const full = q.data ? q.data.openCount >= q.data.maxOpen : false;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Reel requests"
        subtitle="Ask local YouTube creators to make a reel about your shop. Interested creators call or WhatsApp you; you agree the deal with them directly."
        actions={
          <Button leftIcon={<Plus className="size-4" />} disabled={!q.data || full} onClick={() => setEditing('new')}>
            New request
          </Button>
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
          <p className="text-sm text-muted">
            {q.data.openCount} of {q.data.maxOpen} open requests{full ? ' — close one to post another.' : '.'} Adsapp never takes a cut and doesn’t check what creators offer.
          </p>
          {q.data.items.length === 0 ? (
            <Card>
              <EmptyState icon={<Megaphone className="size-6" />} title="No reel requests yet" body="Say what you want filmed and what you offer the creator, like “₹2,000” or “dinner for two”." />
            </Card>
          ) : (
            <ul className="flex flex-col gap-3">
              {q.data.items.map((r) => (
                <li key={r.id}>
                  <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:p-5">
                    {r.images[0] && <Img src={r.images[0].sizes.sm} alt="" className="aspect-[4/5] w-24 shrink-0 rounded-[8px] object-cover" />}
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={STATE[r.state].tone}>{STATE[r.state].label}</Badge>
                        <span className="text-sm text-muted">until {date(r.endsAt)}</span>
                      </div>
                      <p className="font-semibold break-words">{r.title}</p>
                      <p className="line-clamp-2 text-sm break-words text-muted">{r.details}</p>
                      {r.creatorOffer && <p className="text-sm">For the creator: {r.creatorOffer}</p>}
                      <p className="text-sm text-muted">
                        {r.views} creators saw it · {r.contactTaps} called or messaged
                      </p>
                    </div>
                    <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-stretch">
                      {r.state === 'open' && (
                        <>
                          <Button size="sm" variant="outline" leftIcon={<Pencil className="size-3.5" />} onClick={() => setEditing(r)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="soft" onClick={() => setConfirm({ r, what: 'close' })}>
                            Close
                          </Button>
                        </>
                      )}
                      {r.state !== 'removed' && (
                        <Button size="sm" variant="ghost" onClick={() => setConfirm({ r, what: 'delete' })}>
                          Delete
                        </Button>
                      )}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'New reel request' : 'Edit reel request'} size="lg">
        {editing && <ReelRequestForm request={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </Sheet>
      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.what === 'close' ? 'Close this request?' : 'Delete this request?'}
        body={confirm?.what === 'close' ? 'Creators stop seeing it. You keep it in your list.' : 'It is gone for good, with its numbers.'}
        confirmLabel={confirm?.what === 'close' ? 'Close request' : 'Delete'}
        tone="danger"
        loading={busy}
        onConfirm={() => {
          if (!confirm) return;
          setBusy(true);
          (confirm.what === 'close' ? close(confirm.r.id) : remove(confirm.r.id))
            .then(() => {
              toast.success(confirm.what === 'close' ? 'Request closed' : 'Request deleted');
              setConfirm(null);
            })
            .catch((e: unknown) => toast.error(errorMessage(e)))
            .finally(() => setBusy(false));
        }}
      />
    </div>
  );
}

/** `<input type="date">` is an India date; the request runs to the end of that day. */
const endIso = (d: string) => (d ? `${d}T23:59:59+05:30` : '');
const isoDay = (iso: string) => new Date(new Date(iso).getTime() + 330 * 60_000).toISOString().slice(0, 10);

interface Values {
  title: string;
  details: string;
  creatorOffer: string;
  endsAt: string;
  /** Errors on photos and categories land here. */
  images: string;
  categoryIds: string;
}

function ReelRequestForm({ request, onDone }: { request: ShopReelRequest | null; onDone: () => void }) {
  const { upload, create, update } = useReelRequestActions();
  const categories = useCategories();
  const [photos, setPhotos] = useState<UploadedImage[]>(request?.images ?? []);
  const [cats, setCats] = useState<string[]>(request?.categories.map((c) => c.id) ?? []);
  const form = useForm<Values>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: { title: request?.title ?? '', details: request?.details ?? '', creatorOffer: request?.creatorOffer ?? '', endsAt: request ? isoDay(request.endsAt) : '', images: '', categoryIds: '' },
  });
  const { register, formState } = form;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        form.clearErrors();
        void form.handleSubmit(async (v) => {
          const body: ReelRequestInput = {
            title: v.title,
            details: v.details,
            creatorOffer: v.creatorOffer.trim() || null,
            images: photos.map((p) => p.key),
            categoryIds: cats,
            endsAt: endIso(v.endsAt),
          };
          const r = reelRequestInputSchema.safeParse(body);
          if (!r.success) {
            for (const i of r.error.issues) {
              const f = String(i.path[0] ?? '') as keyof Values;
              const message = f === 'endsAt' ? 'Pick the last day creators can see it' : f === 'title' ? 'Use 3 to 80 characters' : f === 'details' ? 'Describe what you want in at least 10 characters' : i.message;
              form.setError(f in v ? f : 'root.server', { message });
            }
            return;
          }
          try {
            if (request) await update(request.id, body);
            else await create(body);
            toast.success(request ? 'Request saved' : 'Request posted. Creators near you can see it now.');
            onDone();
          } catch (err) {
            if (isApiError(err, 'NOT_FOUND') && !request) form.setError('root.server', { message: 'Reel requests aren’t open yet. Adsapp will switch them on soon.' });
            else if (isApiError(err, 'FORBIDDEN')) form.setError('root.server', { message: 'Reel requests are for shops that are live on Adsapp.' });
            else applyServerError(form, err);
          }
        })(e);
      }}
    >
      <Field label="What should the reel show?" required error={formState.errors.title?.message}>
        {(f) => <Input icon={<Clapperboard />} {...f} maxLength={REEL_REQUEST_LIMITS.TITLE_MAX} placeholder="A 30-second reel of our new biryani" {...register('title')} />}
      </Field>
      <Field label="Details" required error={formState.errors.details?.message} hint="What to film, when to come, anything creators should know.">
        {(f) => <Textarea {...f} rows={4} maxLength={REEL_REQUEST_LIMITS.DETAILS_MAX} {...register('details')} />}
      </Field>
      <Field label="What you offer the creator" optional error={formState.errors.creatorOffer?.message} hint="Free text. Adsapp doesn’t check or handle it.">
        {(f) => <Input icon={<Gift />} {...f} maxLength={REEL_REQUEST_LIMITS.OFFER_MAX} placeholder="₹2,000, or dinner for two" {...register('creatorOffer')} />}
      </Field>
      <Field label="Open until" required error={formState.errors.endsAt?.message}>
        {(f) => {
          const today = isoDay(new Date().toISOString());
          return (
            <Controller
              control={form.control}
              name="endsAt"
              render={({ field }) => (
                <DateChoice
                  id={f.id}
                  aria-describedby={f['aria-describedby']}
                  presets={[
                    { label: '1 week', value: addDays(today, 7) },
                    { label: '2 weeks', value: addDays(today, 14) },
                  ]}
                  value={field.value}
                  min={today}
                  onChange={(v) => {
                    field.onChange(v);
                    field.onBlur();
                  }}
                />
              )}
            />
          );
        }}
      </Field>
      <PhotoGrid label="Photos" optional max={REEL_REQUEST_LIMITS.PHOTOS_MAX} aspect="portrait" photos={photos} onChange={setPhotos} upload={upload} error={formState.errors.images?.message} hint="First photo is the cover. JPG, PNG or WebP." />
      <div className="flex flex-col gap-2">
        <FieldLabel optional aside={`${cats.length} of ${REEL_REQUEST_LIMITS.CATEGORIES_MAX}`}>Kind of creator</FieldLabel>
        <div className="flex flex-wrap gap-2">
          {(categories.data ?? []).map((c) => {
            const on = cats.includes(c.id);
            return (
              <Chip key={c.id} tone="choice" selected={on} onClick={() => setCats((all) => (on ? all.filter((x) => x !== c.id) : all.length < REEL_REQUEST_LIMITS.CATEGORIES_MAX ? [...all, c.id] : all))}>
                {c.name}
              </Chip>
            );
          })}
        </div>
        {formState.errors.categoryIds?.message && <FieldError>{formState.errors.categoryIds.message}</FieldError>}
      </div>
      <Notice tone="info">Creators see your shop’s WhatsApp and phone numbers so they can reach you.</Notice>
      <FormError errors={formState.errors} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={formState.isSubmitting}>
          {request ? 'Save' : 'Post request'}
        </Button>
      </div>
    </form>
  );
}
