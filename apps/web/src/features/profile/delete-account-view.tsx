'use client';

import {
  deleteConfirmMatches,
  deleteConfirmText,
  otpCodeSchema,
  type Profile,
} from '@adsapp/shared';
import { Button, Card, Field, Input, Notice, OtpInput, Segmented } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { phone } from '@/lib/format';
import { Trash2 } from 'lucide-react';

type Channel = 'whatsapp' | 'email';

/**
 * Delete account (U-20, DPDP Act): the user types "delete <name>" (or their
 * phone or email when the account has no name; decided 19 Dec 2026), a code
 * goes to their own phone or email, then the server removes personal data.
 * The server checks the typed text on both steps; owners with a shop get
 * ACCOUNT_DELETE_BLOCKED. Each step has its own form, so step 1 never waits
 * for a code that hasn't been sent yet.
 */
export function DeleteAccountView({
  profile,
  onSendCode,
  onDelete,
}: {
  profile: Profile;
  onSendCode: (channel: Channel, confirm: string) => Promise<void>;
  onDelete: (channel: Channel, code: string, confirm: string) => Promise<void>;
}) {
  const channels = [
    ...(profile.phone ? [{ value: 'whatsapp' as const, label: phone(profile.phone) }] : []),
    ...(profile.email ? [{ value: 'email' as const, label: profile.email }] : []),
  ];
  const [channel, setChannel] = useState<Channel>(channels[0]?.value ?? 'whatsapp');
  const expected = deleteConfirmText(profile);
  const [confirmed, setConfirmed] = useState<string | null>(null);

  const sendForm = useForm<{ confirm: string }>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(
      z.object({
        confirm: z
          .string()
          .refine((t) => deleteConfirmMatches(t, expected), `Type "${expected}" exactly`),
      }),
    ),
    defaultValues: { confirm: '' },
  });
  const codeForm = useForm<{ code: string }>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(z.object({ code: otpCodeSchema })),
    defaultValues: { code: '' },
  });
  const typed = useWatch({ control: sendForm.control, name: 'confirm' });

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Delete account" back={{ href: '/profile', label: 'Back to profile' }} />
      <Card className="flex flex-col gap-4 p-4 sm:p-[18px]">
        <Notice tone="danger" title="This can't be undone">
          We delete your name, phone, email, saved locations, follows, likes and notifications.
          Coupons you haven't used expire. Shops keep their order records without your details.
        </Notice>
        {confirmed === null ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={sendForm.handleSubmit(async ({ confirm }) => {
              try {
                await onSendCode(channel, confirm);
                setConfirmed(confirm);
              } catch (e) {
                applyServerError(sendForm, e);
              }
            })}
          >
            <Field
              label={
                <>
                  Type <span className="font-mono font-semibold select-all">{expected}</span> to
                  confirm
                </>
              }
              required
              error={sendForm.formState.errors.confirm?.message}
            >
              {(p) => (
                <Input
                  icon={<Trash2 />}
                  {...p}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={200}
                  placeholder={expected}
                  {...sendForm.register('confirm')}
                />
              )}
            </Field>
            {channels.length > 1 && (
              <div className="flex flex-col gap-2">
                <span className="text-ink text-sm font-bold">Send the confirmation code to</span>
                <Segmented
                  label="Send code to"
                  value={channel}
                  onChange={setChannel}
                  options={channels}
                />
              </div>
            )}
            <FormError errors={sendForm.formState.errors} />
            <Button
              type="submit"
              variant="danger"
              disabled={!deleteConfirmMatches(typed, expected)}
              loading={sendForm.formState.isSubmitting}
            >
              Send confirmation code
            </Button>
          </form>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={codeForm.handleSubmit(async ({ code }) => {
              try {
                await onDelete(channel, code, confirmed);
              } catch (e) {
                applyServerError(codeForm, e);
              }
            })}
          >
            <p className="text-sm">Enter the code we sent to confirm.</p>
            <Controller
              control={codeForm.control}
              name="code"
              render={({ field, fieldState }) => (
                <OtpInput
                  value={field.value}
                  onChange={field.onChange}
                  invalid={!!fieldState.error}
                  autoFocus
                />
              )}
            />
            <FormError errors={codeForm.formState.errors} />
            <Button type="submit" variant="danger" loading={codeForm.formState.isSubmitting}>
              Delete my account
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
