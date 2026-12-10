'use client';

import { otpCodeSchema, type Profile } from '@adsapp/shared';
import { Button, Card, Notice, OtpInput, Segmented } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { applyServerError } from '@/lib/forms';
import { phone } from '@/lib/format';

/**
 * Delete account (U-20, DPDP Act): a code to the user's own phone or email,
 * then the server removes personal data. Owners with a shop get
 * ACCOUNT_DELETE_BLOCKED from the server.
 */
export function DeleteAccountView({
  profile,
  onSendCode,
  onDelete,
}: {
  profile: Profile;
  onSendCode: (channel: 'whatsapp' | 'email') => Promise<void>;
  onDelete: (channel: 'whatsapp' | 'email', code: string) => Promise<void>;
}) {
  const channels = [
    ...(profile.phone ? [{ value: 'whatsapp' as const, label: phone(profile.phone) }] : []),
    ...(profile.email ? [{ value: 'email' as const, label: profile.email }] : []),
  ];
  const [channel, setChannel] = useState<'whatsapp' | 'email'>(channels[0]?.value ?? 'whatsapp');
  const [sent, setSent] = useState(false);
  const form = useForm<{ code: string }>({
    resolver: standardSchemaResolver(z.object({ code: otpCodeSchema })),
    defaultValues: { code: '' },
  });
  const { control, handleSubmit, formState } = form;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Delete account" back={{ href: '/profile', label: 'Back to profile' }} />
      <Card className="flex flex-col gap-4 p-4 sm:p-[18px]">
        <Notice tone="danger" title="This can't be undone">
          We delete your name, phone, email, saved locations, follows, likes and notifications.
          Coupons you haven't used expire. Shops keep their order records without your details.
        </Notice>
        {!sent ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={handleSubmit(async () => {
              try {
                await onSendCode(channel);
                setSent(true);
              } catch (e) {
                applyServerError(form, e);
              }
            })}
          >
            {channels.length > 1 && (
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Send the confirmation code to</span>
                <Segmented
                  label="Send code to"
                  value={channel}
                  onChange={setChannel}
                  options={channels}
                />
              </div>
            )}
            <FormError errors={formState.errors} />
            <Button type="submit" variant="danger" loading={formState.isSubmitting}>
              Send confirmation code
            </Button>
          </form>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={handleSubmit(async ({ code }) => {
              try {
                await onDelete(channel, code);
              } catch (e) {
                applyServerError(form, e);
              }
            })}
          >
            <p className="text-[15px]">Enter the code we sent to confirm.</p>
            <Controller
              control={control}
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
            <FormError errors={formState.errors} />
            <Button type="submit" variant="danger" loading={formState.isSubmitting}>
              Delete my account
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
