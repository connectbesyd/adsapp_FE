'use client';

import { errorMessage } from '@adsapp/api';
import {
  VIDEO_LIMITS,
  videoInputSchema,
  type VideoInput,
  type VideoPreview,
  youtubeVideoId,
} from '@adsapp/shared';
import { Button, Card, Checkbox, Field, Input, Notice, Textarea } from '@adsapp/ui';
import { Link2 } from 'lucide-react';
import { type BaseSyntheticEvent, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { LocationField, type PlacedAt } from '@/components/location-field';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';

interface Values {
  url: string;
  caption: string;
  paidPartnership: boolean;
  location: string;
  placeName: string;
}

/**
 * Post a YouTube Short (U-25). The link is checked by the server first
 * (POST /videos/preview: public, embeddable, not already on Adsapp); then the
 * place it was made and an optional caption. Creators tick Paid partnership
 * when a shop paid or gave them something for it.
 */
export function VideoForm({
  isCreator,
  preview,
  onSave,
}: {
  isCreator: boolean;
  preview: (url: string) => Promise<VideoPreview>;
  onSave: (body: VideoInput) => Promise<void>;
}) {
  const [checked, setChecked] = useState<VideoPreview | null>(null);
  const [checking, setChecking] = useState(false);
  const [place, setPlace] = useState<PlacedAt>({ location: null, placeName: '' });
  const form = useForm<Values>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: { url: '', caption: '', paidPartnership: false, location: '', placeName: '' },
  });
  const { register, handleSubmit, formState, setError, clearErrors, getValues } = form;

  async function check() {
    clearErrors('url');
    const url = getValues('url');
    if (!youtubeVideoId(url)) {
      setError('url', {
        message: 'Paste a YouTube Shorts link (youtube.com/shorts/… or youtu.be/…)',
      });
      return;
    }
    setChecking(true);
    try {
      setChecked(await preview(url));
    } catch (e) {
      setChecked(null);
      setError('url', { message: errorMessage(e) });
    } finally {
      setChecking(false);
    }
  }

  // `location` and `placeName` aren't registered inputs: an error set on them
  // stays until cleared by hand and blocks handleSubmit, so clear them first.
  const submit = (e?: BaseSyntheticEvent) => {
    clearErrors(['location', 'placeName']);
    return validate(e);
  };
  const validate = handleSubmit(async (v) => {
    clearErrors();
    const body: VideoInput = {
      url: v.url,
      location: place.location ?? { lat: NaN, lng: NaN },
      placeName: place.placeName,
      caption: v.caption.trim() || null,
      paidPartnership: isCreator ? v.paidPartnership : false,
    };
    const r = videoInputSchema.safeParse(body);
    if (!r.success || !place.location) {
      if (!place.location) setError('location', { message: 'Choose where the video was made' });
      for (const i of r.success ? [] : r.error.issues) {
        const f = String(i.path[0] ?? '');
        if (f === 'location') continue;
        // The place name is asked for only once a place is chosen; never show zod's raw text (test report N-2).
        if (f === 'placeName') {
          if (place.location)
            setError('placeName', {
              message: place.placeName.trim()
                ? `Use 2 to ${VIDEO_LIMITS.PLACE_NAME_MAX} characters for the place name`
                : 'Give the place a name, like “Marine Drive, Kochi”',
            });
          continue;
        }
        if (f in v) setError(f as keyof Values, { message: i.message });
      }
      return;
    }
    try {
      await onSave(body);
    } catch (e) {
      applyServerError(form, e);
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Post a video"
        subtitle="Share a YouTube Short made around here."
        back={{ href: '/videos', label: 'Back to videos' }}
      />
      <Card className="flex flex-col gap-5 p-4 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <Field
            label="YouTube Shorts link"
            required
            error={formState.errors.url?.message}
            className="flex-1"
          >
            {(p) => (
              <div className="relative">
                <Link2
                  className="text-muted pointer-events-none absolute top-3 left-3.5 size-5"
                  aria-hidden
                />
                <Input
                  {...p}
                  type="url"
                  inputMode="url"
                  placeholder="https://youtube.com/shorts/…"
                  className="pl-11"
                  {...register('url', { onChange: () => setChecked(null) })}
                />
              </div>
            )}
          </Field>
          <Button
            variant="soft"
            loading={checking}
            onClick={() => void check()}
            className="sm:mb-0"
          >
            Check link
          </Button>
        </div>
        {checked && (
          <div className="rounded-control bg-subtle flex gap-3 p-3">
            {checked.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
              <img
                src={checked.thumbnailUrl}
                alt=""
                className="aspect-[9/16] w-16 shrink-0 rounded-[6px] object-cover"
              />
            )}
            <div className="min-w-0">
              <p className="line-clamp-2 font-semibold">{checked.title}</p>
              <p className="text-muted text-sm">{checked.channelHandle ?? checked.channelName}</p>
            </div>
          </div>
        )}
        <LocationField
          label="Where was it made"
          value={place}
          onChange={(next) => {
            clearErrors(['location', 'placeName']);
            setPlace(next);
          }}
          error={formState.errors.location?.message}
          nameError={formState.errors.placeName?.message}
          nameMax={VIDEO_LIMITS.PLACE_NAME_MAX}
        />
        <Field label="Caption" optional error={formState.errors.caption?.message}>
          {(p) => (
            <Textarea
              {...p}
              rows={2}
              maxLength={VIDEO_LIMITS.CAPTION_MAX}
              {...register('caption')}
            />
          )}
        </Field>
        {isCreator && (
          <Checkbox
            label="Paid partnership: a shop paid me or gave me something for this video"
            {...register('paidPartnership')}
          />
        )}
        <Notice tone="info">
          Videos stay on YouTube. Adsapp shows the link with YouTube's player.
        </Notice>
      </Card>
      <FormError errors={formState.errors} />
      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={formState.isSubmitting}>
          Post video
        </Button>
      </div>
    </form>
  );
}
