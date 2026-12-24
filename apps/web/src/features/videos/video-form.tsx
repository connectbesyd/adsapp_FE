'use client';

import { errorMessage } from '@adsapp/api';
import {
  VIDEO_LIMITS,
  videoInputSchema,
  type VideoInput,
  type VideoPreview,
  youtubeVideoId,
} from '@adsapp/shared';
import { Button, Card, Checkbox, Field, Notice, Textarea } from '@adsapp/ui';
import { type BaseSyntheticEvent, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { LocationField, type PlacedAt } from '@/components/location-field';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { YoutubeLinkField } from './youtube-link-field';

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
  const form = useForm<Values>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: { url: '', caption: '', paidPartnership: false, location: '', placeName: '' },
  });
  const { register, handleSubmit, formState, setError, clearErrors, setValue } = form;

  const url = useWatch({ control: form.control, name: 'url' });
  // Answers to an older link are dropped when a newer one was pasted since.
  const latest = useRef('');

  async function check(link: string) {
    latest.current = link;
    clearErrors('url');
    if (!youtubeVideoId(link)) {
      setError('url', { message: 'That isn’t a YouTube link. Copy it in YouTube: Share → Copy link.' });
      return;
    }
    setChecking(true);
    try {
      const r = await preview(link);
      if (latest.current === link) setChecked(r);
    } catch (e) {
      if (latest.current !== link) return;
      setChecked(null);
      setError('url', { message: errorMessage(e) });
    } finally {
      if (latest.current === link) setChecking(false);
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
        <YoutubeLinkField
          value={url}
          onChange={(v) => {
            setValue('url', v);
            clearErrors('url');
            latest.current = '';
            setChecking(false);
            setChecked(null);
          }}
          onCheck={(v) => void check(v)}
          checking={checking}
          checked={checked}
          error={formState.errors.url?.message}
        />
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
              rows={3}
              maxLength={VIDEO_LIMITS.CAPTION_MAX}
              placeholder="e.g. Fresh batch of kulfi, made this morning"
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
