'use client';

import { createReportSchema, REPORT_REASONS, type ReportReason, type ReportTargetType } from '@adsapp/shared';
import { Button, Field, FieldError, FieldLabel, Notice, OptionList, Sheet, Textarea } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { CheckCircle2 } from 'lucide-react';
import { type BaseSyntheticEvent, useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { type z } from 'zod';
import { FormError } from '@/components/form-error';
import { ImageField, type UploadedImage } from '@/components/image-field';
import { applyServerError } from '@/lib/forms';

const REASON_LABELS: Record<ReportReason, string> = {
  fake_shop: 'Fake shop',
  wrong_location: 'Wrong location',
  offer_not_honoured: 'Offer or coupon not honoured',
  banned_items: 'Banned or wrong items',
  offensive: 'Offensive content',
  duplicate: 'Duplicate shop',
  spam: 'Spam',
  misleading: 'Fake or misleading',
  wrong_place_or_date: 'Wrong place or date',
  not_my_video: "Someone else's video, posted without permission",
  copyright: 'Copyright',
  unsafe_work: 'Unsafe or illegal work',
  other: 'Something else',
};

/** The reasons the server accepts for this kind of report (REPORT_REASONS). */
function reasonsFor(type: ReportTargetType): { value: ReportReason; label: string }[] {
  const group = type === 'event' || type === 'video' || type === 'reel_request' ? type : 'shop';
  return REPORT_REASONS[group].map((value) => ({
    value,
    label: value === 'wrong_location' && group === 'shop' ? 'Shop is not at this location' : REASON_LABELS[value],
  }));
}

type Values = z.input<typeof createReportSchema>;

/**
 * Report a shop, offer, event, video or reel request (U-20a, U-27, U-33, CR-14). Login needed (the caller wraps it in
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
  const formId = useId();
  const [done, setDone] = useState<string | null>(null);
  const [photo, setPhoto] = useState<UploadedImage | null>(null);
  const form = useForm<Values>({ mode: 'onBlur', reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(createReportSchema),
    defaultValues: { targetType: target.type, targetId: target.id, reason: undefined, note: '', photo: null },
  });
  const { register, handleSubmit, formState, control } = form;
  const reason = useWatch({ control, name: 'reason' });

  // defaultValues are read once, at the first render: a sheet kept mounted
  // while its target changes (the creator page's videos) would report the
  // first target, or none (''), which the schema refuses with no visible error.
  // Always send the target shown now.
  const submit = (e?: BaseSyntheticEvent) => {
    form.setValue('targetType', target.type);
    form.setValue('targetId', target.id);
    return validate(e);
  };
  const validate = handleSubmit(async (v) => {
    try {
      setDone(await onSubmit({ ...v, photo: photo?.key ?? null }));
    } catch (e) {
      applyServerError(form, e, {
        ALREADY_REPORTED: target.type === 'shop' || target.type === 'offer' || target.type === 'coupon' || target.type === 'item'
          ? 'You already reported this shop in the last 30 days. Our team is checking it.'
          : 'You already reported this. Our team is checking it.',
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
    <Sheet
      open={open}
      onClose={close}
      title={done ? 'Report sent' : `Report ${target.name}`}
      dismissible={!formState.isSubmitting}
      // Always in view, however long the form is; the server's refusal shows next to it.
      footer={
        done ? undefined : (
          <div className="flex w-full flex-col gap-3">
            <FormError errors={formState.errors} />
            <Button type="submit" form={formId} size="lg" block loading={formState.isSubmitting}>
              Send report
            </Button>
          </div>
        )
      }
    >
      {done ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <CheckCircle2 className="size-12 text-success" aria-hidden />
          <p className="text-base font-semibold">{done}</p>
          <p className="text-muted">We'll let you know what we decide.</p>
          <Button onClick={close} className="mt-2">
            Done
          </Button>
        </div>
      ) : (
        <form id={formId} onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2">
              <FieldLabel required>What's wrong?</FieldLabel>
            </legend>
            <Controller
              control={control}
              name="reason"
              render={({ field, fieldState }) => (
                <>
                  <OptionList className="py-0">
                    {reasonsFor(target.type).map((r, i) => (
                      <label key={r.value} className="flex min-h-12 cursor-pointer items-center gap-3 py-2">
                        <input ref={i === 0 ? field.ref : undefined} type="radio" name={field.name} value={r.value} checked={field.value === r.value} onChange={() => field.onChange(r.value)} className="size-5 shrink-0 accent-primary" />
                        <span className={field.value === r.value ? 'font-bold' : undefined}>{r.label}</span>
                      </label>
                    ))}
                  </OptionList>
                  {fieldState.error && (
                    <FieldError>Pick the reason that fits best.</FieldError>
                  )}
                </>
              )}
            />
          </fieldset>
          <Field label={reason === 'other' ? 'Tell us what is wrong' : 'Anything else?'} required={reason === 'other'} optional={reason !== 'other'} error={formState.errors.note?.message}>
            {(p) => <Textarea {...p} rows={3} maxLength={500} {...register('note')} />}
          </Field>
          <ImageField label="Photo" optional value={photo} onChange={setPhoto} upload={uploadPhoto} aspect="wide" />
          <Notice tone="info">Reports go to the Adsapp team. A report alone never takes anything down.</Notice>
        </form>
      )}
    </Sheet>
  );
}
