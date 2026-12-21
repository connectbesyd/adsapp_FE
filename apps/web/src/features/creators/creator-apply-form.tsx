'use client';

import {
  CREATOR_LIMITS,
  type CreatorApplicationInput,
  creatorApplicationInputSchema,
} from '@adsapp/shared';
import { errorMessage, isApiError } from '@adsapp/api';
import { Button, Card, Checkbox, Chip, Field, Input, Textarea } from '@adsapp/ui';
import { Send } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { applyServerError } from '@/lib/forms';
import { useCategories } from '@/queries/browse';
import { type Shot, ScreenshotPicker } from './screenshot-picker';

interface Values {
  channelUrl: string;
  subscribers: string;
  homePincode: string;
  bio: string;
  consent: boolean;
  categoryIds: string;
  screenshots: string;
}

/** Same fields in the apply form and the creator's profile edit. */
export function CategoryPicker({
  value,
  onChange,
  error,
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  error?: string;
}) {
  const categories = useCategories();
  const full = value.length >= CREATOR_LIMITS.CATEGORIES_MAX;
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="text-sm font-medium">
        What you make videos about (up to {CREATOR_LIMITS.CATEGORIES_MAX}){' '}
        <span className="text-danger">*</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {(categories.data ?? []).map((c) => {
          const on = value.includes(c.id);
          return (
            <Chip
              key={c.id}
              selected={on}
              onClick={() =>
                on ? onChange(value.filter((x) => x !== c.id)) : !full && onChange([...value, c.id])
              }
              className={!on && full ? 'opacity-50' : undefined}
            >
              {c.name}
            </Chip>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/**
 * Apply to the creator programme (CR-01): channel link, subscribers, 1–3
 * private YouTube Studio screenshots, home pincode, 1–3 categories, bio.
 * The shared schema gives quick feedback; the server checks everything again
 * (minimum subscribers, known pincode, one channel per creator…).
 */
export function CreatorApplyForm({
  minSubscribers,
  upload,
  onApply,
}: {
  minSubscribers: number;
  upload: (file: File, onProgress: (f: number) => void) => Promise<string>;
  onApply: (body: CreatorApplicationInput) => Promise<void>;
}) {
  const [shots, setShots] = useState<Shot[]>([]);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const form = useForm<Values>({ mode: 'onBlur', reValidateMode: 'onBlur',
    defaultValues: {
      channelUrl: '',
      subscribers: '',
      homePincode: '',
      bio: '',
      consent: false,
      categoryIds: '',
      screenshots: '',
    },
  });
  const { register, handleSubmit, formState, setError, clearErrors } = form;
  const uploading = shots.some((s) => !s.key && !s.error);

  // Errors set by hand on fields the form doesn't register (screenshots,
  // categories) would block handleSubmit forever: clear them first.
  const validate = handleSubmit(async (v) => {
    if (uploading)
      return setError('screenshots', { message: 'Wait for the screenshots to finish uploading' });
    if (shots.some((s) => s.error))
      return setError('screenshots', {
        message: 'Remove the screenshots that failed and add them again',
      });
    const body: CreatorApplicationInput = {
      channelUrl: v.channelUrl,
      subscribers: v.subscribers.trim() === '' ? NaN : Number(v.subscribers.replace(/[,\s]/g, '')),
      screenshots: shots.map((s) => s.key!),
      homePincode: v.homePincode.trim(),
      categoryIds,
      bio: v.bio,
      consent: v.consent as true,
    };
    const r = creatorApplicationInputSchema.safeParse(body);
    if (!r.success) {
      for (const i of r.error.issues) {
        const f = String(i.path[0] ?? '');
        const message =
          f === 'subscribers'
            ? 'Enter your subscriber count, like 12500'
            : f === 'screenshots'
              ? 'Add at least one screenshot'
              : f === 'categoryIds'
                ? 'Pick at least one category'
                : f === 'homePincode'
                  ? 'Enter your 6-digit pincode'
                  : f === 'bio'
                    ? `Write ${10} to ${CREATOR_LIMITS.BIO_MAX} characters about your channel`
                    : i.message;
        if (f in v) setError(f as keyof Values, { message });
      }
      return;
    }
    if (r.data.subscribers < minSubscribers)
      return setError('subscribers', {
        message: `Creators need at least ${minSubscribers.toLocaleString('en-IN')} subscribers`,
      });
    try {
      await onApply(body);
    } catch (e) {
      // Errors that name a field go on it; the rest show at the top.
      const field = isApiError(e) ? e.detail<string>('field') : undefined;
      if (field && field in v) setError(field as keyof Values, { message: errorMessage(e) });
      else applyServerError(form, e);
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        clearErrors();
        void validate(e);
      }}
      className="flex flex-col gap-4"
    >
      <FormError errors={formState.errors} />
      <Card className="flex flex-col gap-5 p-4 sm:p-6">
        <Field
          label="YouTube channel link"
          required
          error={formState.errors.channelUrl?.message}
          hint="Like youtube.com/@yourname"
        >
          {(p) => (
            <Input
              {...p}
              {...register('channelUrl')}
              inputMode="url"
              autoComplete="url"
              placeholder="https://youtube.com/@yourname"
            />
          )}
        </Field>
        <Field
          label="Subscribers"
          required
          error={formState.errors.subscribers?.message}
          hint={`At least ${minSubscribers.toLocaleString('en-IN')}.`}
        >
          {(p) => (
            <Input {...p} {...register('subscribers')} inputMode="numeric" placeholder="12500" />
          )}
        </Field>
        <ScreenshotPicker
          shots={shots}
          onChange={setShots}
          upload={upload}
          error={formState.errors.screenshots?.message}
        />
        <Field
          label="Home pincode"
          required
          error={formState.errors.homePincode?.message}
          hint="You are ranked with creators in the same district."
        >
          {(p) => (
            <Input
              {...p}
              {...register('homePincode')}
              inputMode="numeric"
              maxLength={6}
              autoComplete="postal-code"
              placeholder="682030"
            />
          )}
        </Field>
        <CategoryPicker
          value={categoryIds}
          onChange={setCategoryIds}
          error={formState.errors.categoryIds?.message}
        />
        <Field
          label="About your channel"
          required
          error={formState.errors.bio?.message}
          hint={`10 to ${CREATOR_LIMITS.BIO_MAX} characters. Shown on your creator page.`}
        >
          {(p) => (
            <Textarea
              {...p}
              {...register('bio')}
              rows={4}
              maxLength={CREATOR_LIMITS.BIO_MAX}
              placeholder="Food and shop reviews around Kochi, every week."
            />
          )}
        </Field>
        <Checkbox
          {...register('consent')}
          error={formState.errors.consent?.message}
          label={
            <>
              I own this channel, my screenshots are real, and I accept the{' '}
              <Link href="/terms" className="text-primary-ink font-semibold hover:underline">
                creator terms
              </Link>
              .
            </>
          }
        />
      </Card>
      <div className="flex justify-end">
        <Button
          type="submit"
          loading={formState.isSubmitting}
          disabled={uploading}
          leftIcon={<Send className="size-4" />}
        >
          Send application
        </Button>
      </div>
    </form>
  );
}
