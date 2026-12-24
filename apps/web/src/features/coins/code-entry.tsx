'use client';

import { isApiError } from '@adsapp/api';
import { type CreatorCodeResult, creatorCodeInputSchema } from '@adsapp/shared';
import { Button, Card, Field, Input } from '@adsapp/ui';
import { Gift, Ticket } from '@/components/solid-icons';
import { useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { date } from '@/lib/format';
import { applyServerError } from '@/lib/forms';

/**
 * Enter a creator code (CR-07): new customer accounts only, once, until
 * `enterBy`. The server decides everything (CODE_INVALID, CODE_ALREADY_USED,
 * CODE_WINDOW_CLOSED, CODE_ENTRY_LOCKED); this only shows its answer.
 */
export function CodeEntryCard({
  enterBy,
  initialCode = '',
  onEnter,
  onDone,
}: {
  enterBy: string | null;
  initialCode?: string;
  onEnter: (code: string) => Promise<CreatorCodeResult>;
  onDone: (r: CreatorCodeResult) => void;
}) {
  const form = useForm<{ code: string }>({ mode: 'onBlur', reValidateMode: 'onBlur', defaultValues: { code: initialCode } });
  const { register, formState } = form;
  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-[18px]">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
          <Gift className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-semibold">Have a creator’s code?</p>
          <p className="text-sm text-muted">Enter it once{enterBy ? `, by ${date(enterBy)}` : ''}, and get coins when your phone is verified.</p>
        </div>
      </div>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={form.handleSubmit(async (v) => {
          const r = creatorCodeInputSchema.safeParse(v);
          if (!r.success) {
            form.setError('code', { message: 'Enter the code as the creator shared it, like ASHA-27-M' });
            return;
          }
          try {
            onDone(await onEnter(r.data.code));
          } catch (e) {
            if (isApiError(e, 'CODE_INVALID')) form.setError('code', { message: "That code isn't valid. Check it with the creator." });
            else applyServerError(form, e);
          }
        })}
      >
        <Field label="Creator code" required error={formState.errors.code?.message}>
          {(f) => (
            <div className="flex gap-2">
              <Input icon={<Ticket />} {...f} autoCapitalize="characters" autoComplete="off" maxLength={24} placeholder="ASHA-27-M" className="uppercase" {...register('code')} />
              <Button type="submit" loading={formState.isSubmitting}>
                Use code
              </Button>
            </div>
          )}
        </Field>
        <FormError errors={formState.errors} />
      </form>
    </Card>
  );
}
