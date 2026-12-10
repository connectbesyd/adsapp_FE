'use client';

import { createReportSchema, type ReportReason, type ReportTargetType } from '@adsapp/shared';
import { Button, Field, Notice, Sheet, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { type z } from 'zod';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { applyServerError } from '@/lib/forms';

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'fake_shop', label: 'Fake shop' },
  { value: 'wrong_location', label: 'Shop is not at this location' },
  { value: 'offer_not_honoured', label: 'Offer or coupon not honoured' },
  { value: 'banned_items', label: 'Banned or wrong items' },
  { value: 'offensive', label: 'Offensive content' },
  { value: 'duplicate', label: 'Duplicate shop' },
  { value: 'other', label: 'Something else' },
];

type Values = z.input<typeof createReportSchema>;

/**
 * Report a shop or offer (U-20a). Login needed (the caller wraps it in
 * requireLogin). A report never pauses anything by itself; the server
 * enforces one per shop every 30 days (ALREADY_REPORTED).
 */
export function ReportSheet({
  open,
  onClose,
  target,
  onSubmit,
  uploadPhoto,
}: {
  open: boolean;
  onClose: () => void;
  target: { type: ReportTargetType; id: string; name: string };
  onSubmit: (values: Values) => Promise<string>;
  uploadPhoto: (file: File, onProgress: (f: number) => void) => Promise<string>;
}) {
  const [done, setDone] = useState<string | null>(null);
  const [photo, setPhoto] = useState<UploadedImage | null>(null);
  const form = useForm<Values>({
    resolver: standardSchemaResolver(createReportSchema),
    defaultValues: { targetType: target.type, targetId: target.id, reason: undefined, note: '', photo: null },
  });
  const { register, handleSubmit, formState, control, watch } = form;
  const reason = watch('reason');

  const submit = handleSubmit(async (v) => {
    try {
      setDone(await onSubmit({ ...v, photo: photo?.key ?? null }));
    } catch (e) {
      applyServerError(form, e, {
        ALREADY_REPORTED: 'You already reported this shop in the last 30 days. Our team is checking it.',
      });
    }
  });

  function close() {
    setDone(null);
    setPhoto(null);
    form.reset();
    onClose();
  }

  return (
    <Sheet open={open} onClose={close} title={done ? 'Report sent' : `Report ${target.name}`} dismissible={!formState.isSubmitting}>
      {done ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <CheckCircle2 className="size-12 text-success" aria-hidden />
          <p className="text-[17px] font-semibold">{done}</p>
          <p className="text-muted">We'll let you know what we decide.</p>
          <Button onClick={close} className="mt-2">
            Done
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-sm font-medium">What's wrong?</legend>
            <Controller
              control={control}
              name="reason"
              render={({ field, fieldState }) => (
                <>
                  {REASONS.map((r) => (
                    <label key={r.value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 hover:bg-subtle">
                      <input type="radio" name={field.name} value={r.value} checked={field.value === r.value} onChange={() => field.onChange(r.value)} className="size-5 accent-primary" />
                      <span>{r.label}</span>
                    </label>
                  ))}
                  {fieldState.error && (
                    <p role="alert" className="text-sm text-danger">
                      Pick a reason
                    </p>
                  )}
                </>
              )}
            />
          </fieldset>
          <Field label={reason === 'other' ? 'Tell us what is wrong' : 'Anything else? (optional)'} error={formState.errors.note?.message}>
            {(p) => <Textarea {...p} rows={3} maxLength={500} {...register('note')} />}
          </Field>
          <ImageField label="Photo (optional)" value={photo} onChange={setPhoto} upload={uploadPhoto} aspect="wide" />
          <Notice tone="info">Reports go to the Adsapp team. A report alone never takes a shop down.</Notice>
          <FormError errors={formState.errors} />
          <Button type="submit" size="lg" block loading={formState.isSubmitting}>
            Send report
          </Button>
        </form>
      )}
    </Sheet>
  );
}
