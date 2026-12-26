'use client';

import { REFERRAL_CODE_MAX, referralCodeSchema } from '@adsapp/shared';
import { Button, Card, Field, Input } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const referralForm = z.object({ referralCode: referralCodeSchema });
type ReferralForm = z.input<typeof referralForm>;

/**
 * Asked once, after the phone and email are verified and before the shop exists
 * (owner, 25 Dec 2026): who told them about Adsapp. Optional. The code is saved
 * with the shop (POST /shop) and can't be changed after that.
 */
export function ReferralStep({
  code,
  onDone,
}: {
  /** What they typed before, when they come back to change it. */
  code: string | null;
  /** null = no code. */
  onDone: (code: string | null) => void;
}) {
  const { register, handleSubmit, formState } = useForm<
    ReferralForm,
    unknown,
    z.output<typeof referralForm>
  >({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(referralForm),
    defaultValues: { referralCode: code ?? '' },
  });
  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold sm:text-2xl">Did someone refer you?</h1>
        <p className="text-muted">If someone told you about Adsapp, type their code. If not, skip this.</p>
      </div>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={handleSubmit((v) => onDone(v.referralCode))}
      >
        <Field
          label="Referral code"
          optional
          hint="You can't change it once your shop is created."
          error={formState.errors.referralCode?.message}
        >
          {(p) => (
            <Input
              {...p}
              icon={<UserPlus />}
              maxLength={REFERRAL_CODE_MAX}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="uppercase"
              {...register('referralCode')}
            />
          )}
        </Field>
        <Button type="submit" size="lg" block>
          Continue
        </Button>
        <Button variant="ghost" block onClick={() => onDone(null)}>
          Skip
        </Button>
      </form>
    </Card>
  );
}
