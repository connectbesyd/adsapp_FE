'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type MyVideo, shopVideoInputSchema, VIDEO_LIMITS, type VideoPreview, videoPreviewSchema } from '@adsapp/shared';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, Notice, Sheet, Skeleton, Textarea, UsageMeter } from '@adsapp/ui';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { Clapperboard } from '@/components/solid-icons';
import { PackagesLink } from '@/components/web-only';
import { useCanBuy } from '@/lib/native';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { When } from '@/components/when';
import { ago } from '@/lib/format';
import { applyServerError } from '@/lib/forms';
import { videoStatus } from '@/features/videos/video-views';
import { YoutubeLinkField } from '@/features/videos/youtube-link-field';
import { YoutubeIcon } from '@/components/brand-icons';
import { useOwnShopVideos, useShopVideoActions } from '@/queries/shop-extras';

/** Shop videos (S-20): YouTube links on the shop page and the videos feed, up to the package's limit. */
export function ShopVideosView() {
  const q = useOwnShopVideos();
  const { update, remove } = useShopVideoActions();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<MyVideo | null>(null);
  const [deleting, setDeleting] = useState<MyVideo | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const canBuy = useCanBuy();

  async function toggleHidden(v: MyVideo) {
    setBusy(v.id);
    try {
      await update(v.id, { hidden: !v.hiddenByOwner });
      toast.success(v.hiddenByOwner ? 'Showing again' : 'Hidden from customers');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const full = q.data ? q.data.used >= q.data.limit : true;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Videos"
        subtitle="Add YouTube Shorts about your shop. They show on your shop page and in the videos feed near you."
        actions={
          q.data && q.data.limit > 0 && (
            <Button leftIcon={<Plus className="size-4" />} disabled={full} onClick={() => setAdding(true)}>
              Add video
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
          {q.data.limit === 0 ? (
            <Notice tone="info" title="Your package has no shop videos" action={<PackagesLink className="font-semibold underline">See packages</PackagesLink>}>
              {canBuy && 'Paid packages let you add YouTube videos to your shop page.'}
            </Notice>
          ) : (
            <Card className="p-4 sm:p-5">
              <UsageMeter label="Videos showing" used={q.data.used} limit={q.data.limit} />
              {full && <p className="text-muted mt-2 text-sm">You are at your package’s limit. Hide or delete a video to add another.</p>}
            </Card>
          )}
          {q.data.items.length === 0 ? (
            <Card>
              <EmptyState icon={<Clapperboard className="size-6" />} title="No videos yet" body={q.data.limit > 0 ? 'Paste a YouTube Shorts link to add one.' : undefined} />
            </Card>
          ) : (
            <ul className="flex flex-col gap-3">
              {q.data.items.map((v) => {
                const s = videoStatus(v);
                return (
                  <li key={v.id}>
                    <Card className="flex gap-3 p-3 sm:p-4">
                      <div className="aspect-[9/16] w-20 shrink-0 overflow-hidden rounded-[8px] bg-black">
                        {v.thumbnailUrl && (
                          // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
                          <img src={v.thumbnailUrl} alt="" className="size-full object-cover" />
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <Badge tone={s.tone} className="self-start">
                          {s.label}
                        </Badge>
                        <p className="line-clamp-2 font-semibold">{v.caption || v.title}</p>
                        <p className="text-muted text-sm">
                          {v.channelName} · <When>{ago(v.postedAt)}</When>
                        </p>
                        {v.statusReason && <p className="text-danger text-sm">Reason: {v.statusReason}</p>}
                        <div className="mt-auto flex flex-wrap gap-2 pt-1">
                          <Button size="sm" variant="outline" leftIcon={<Pencil className="size-3.5" />} onClick={() => setEditing(v)}>
                            Caption
                          </Button>
                          {v.status === 'live' && (
                            <Button size="sm" variant="ghost" loading={busy === v.id} leftIcon={v.hiddenByOwner ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />} onClick={() => void toggleHidden(v)}>
                              {v.hiddenByOwner ? 'Show' : 'Hide'}
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" leftIcon={<Trash2 className="size-3.5" />} onClick={() => setDeleting(v)}>
                            Delete
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {adding && <AddVideoSheet onDone={() => setAdding(false)} />}
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="Edit caption">
        {editing && <CaptionForm video={editing} onDone={() => setEditing(null)} />}
      </Sheet>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete this video?"
        body="It leaves your shop page and the feed. The video stays on YouTube."
        confirmLabel="Delete"
        tone="danger"
        loading={busy === 'delete'}
        onConfirm={() => {
          if (!deleting) return;
          setBusy('delete');
          remove(deleting.id)
            .then(() => {
              toast.success('Video deleted');
              setDeleting(null);
            })
            .catch((e: unknown) => toast.error(errorMessage(e)))
            .finally(() => setBusy(null));
        }}
      />
    </div>
  );
}

/**
 * "Add a video" (owner's design, 21 Dec 2026): YouTube icon header, the link box with Paste
 * (checked as soon as it is pasted), an optional caption, and Cancel / Add video in the footer.
 */
function AddVideoSheet({ onDone }: { onDone: () => void }) {
  const { preview, add } = useShopVideoActions();
  const [checked, setChecked] = useState<VideoPreview | null>(null);
  const [checking, setChecking] = useState(false);
  const form = useForm<{ url: string; caption: string }>({ mode: 'onBlur', reValidateMode: 'onBlur', defaultValues: { url: '', caption: '' } });
  const { register, formState } = form;
  const url = useWatch({ control: form.control, name: 'url' });
  // Answers to an older link are dropped when the owner has pasted another one since.
  const latest = useRef('');

  async function check(link: string) {
    latest.current = link;
    form.clearErrors();
    const ok = shopVideoInputSchema.shape.url.safeParse(link);
    if (!ok.success) {
      form.setError('url', { message: 'That isn’t a YouTube link. Copy it in YouTube: Share → Copy link.' });
      return;
    }
    setChecking(true);
    try {
      const r = videoPreviewSchema.parse(await preview(link));
      if (latest.current === link) setChecked(r);
    } catch (e) {
      if (latest.current !== link) return;
      setChecked(null);
      applyServerError(form, e);
    } finally {
      if (latest.current === link) setChecking(false);
    }
  }

  async function save(v: { url: string; caption: string }) {
    if (!checked) return void check(v.url.trim());
    try {
      await add({ url: v.url.trim(), caption: v.caption.trim() || null });
      toast.success('Video added');
      onDone();
    } catch (e) {
      if (isApiError(e, 'PLAN_LIMIT_REACHED')) form.setError('root.server', { message: 'You are at your package’s video limit. Hide or delete a video first.' });
      else applyServerError(form, e);
    }
  }

  return (
    <Sheet
      open
      onClose={onDone}
      dismissible={!formState.isSubmitting}
      icon={<YoutubeIcon />}
      iconClassName="bg-danger-soft text-[#ff0000]"
      title="Add a video"
      description="Let customers see your shop, food or work before they visit."
      footerNote={checking ? 'Checking the link…' : checked ? 'Link checked. Add a caption if you like.' : 'Paste a YouTube link to continue'}
      footer={
        <>
          <Button size="lg" variant="outline" className="flex-1 sm:flex-none" disabled={formState.isSubmitting} onClick={onDone}>
            Cancel
          </Button>
          <Button size="lg" type="submit" form="add-video-form" className="flex-1 sm:flex-none" disabled={!checked || checking} loading={formState.isSubmitting}>
            Add video
          </Button>
        </>
      }
    >
      <form id="add-video-form" noValidate className="flex flex-col gap-5" onSubmit={(e) => void form.handleSubmit(save)(e)}>
        <YoutubeLinkField
          value={url}
          onChange={(v) => {
            form.setValue('url', v);
            form.clearErrors('url');
            latest.current = '';
            setChecking(false);
            setChecked(null);
          }}
          onCheck={(v) => void check(v)}
          checking={checking}
          checked={checked}
          error={formState.errors.url?.message}
        />
        <Field label="Caption" optional error={formState.errors.caption?.message}>
          {(f) => <Textarea {...f} rows={3} maxLength={VIDEO_LIMITS.CAPTION_MAX} placeholder="e.g. Fresh batch of kulfi, made this morning" {...register('caption')} />}
        </Field>
        <FormError errors={formState.errors} />
      </form>
    </Sheet>
  );
}

function CaptionForm({ video, onDone }: { video: MyVideo; onDone: () => void }) {
  const { update } = useShopVideoActions();
  const form = useForm<{ caption: string }>({ mode: 'onBlur', reValidateMode: 'onBlur', defaultValues: { caption: video.caption ?? '' } });
  const { register, formState } = form;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit(async (v) => {
        try {
          await update(video.id, { caption: v.caption.trim() || null });
          toast.success('Caption saved');
          onDone();
        } catch (e) {
          applyServerError(form, e);
        }
      })}
    >
      <Field label="Caption" optional error={formState.errors.caption?.message}>
        {(f) => <Textarea {...f} rows={3} maxLength={VIDEO_LIMITS.CAPTION_MAX} {...register('caption')} />}
      </Field>
      <FormError errors={formState.errors} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={formState.isSubmitting}>
          Save
        </Button>
      </div>
    </form>
  );
}
