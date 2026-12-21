'use client';

import {
  type OwnerShop,
  SOCIAL_LINK_MAX_LENGTH,
  type ShopSocialInput,
  shopSocialSchema,
} from '@adsapp/shared';
import { Field, Input } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { type ComponentType, type SVGProps, useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { FacebookIcon, InstagramIcon, LinkedinIcon, YoutubeIcon } from '@/components/brand-icons';
import { FormError } from '@/components/form-error';
import { applyServerError } from '@/lib/forms';
import { type ShopDraft } from '@/features/shop-setup/shop-preview';
import { FormSection, StepActions } from '@/features/shop-setup/wizard-steps';

const FIELDS: {
  name: keyof ShopSocialInput;
  label: string;
  placeholder: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}[] = [
  {
    name: 'instagram',
    label: 'Instagram',
    placeholder: 'instagram.com/yourshop',
    icon: InstagramIcon,
  },
  { name: 'facebook', label: 'Facebook', placeholder: 'facebook.com/yourshop', icon: FacebookIcon },
  { name: 'youtube', label: 'YouTube', placeholder: 'youtube.com/@yourshop', icon: YoutubeIcon },
  {
    name: 'linkedin',
    label: 'LinkedIn',
    placeholder: 'linkedin.com/company/yourshop',
    icon: LinkedinIcon,
  },
];

/**
 * Social links (PUT /shop/social): icons on the shop page. All optional; an
 * empty box removes that icon. The server checks each link is that platform's.
 */
export function SocialLinksForm({
  shop,
  onSubmit,
  onDraft,
}: {
  shop: OwnerShop;
  onSubmit: (v: ShopSocialInput) => Promise<void>;
  /** Gets the links as they are typed, for the live preview. Keep it stable (useCallback). */
  onDraft?: (d: ShopDraft) => void;
}) {
  const form = useForm<ShopSocialInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(shopSocialSchema),
    defaultValues: {
      instagram: shop.social.instagram ?? '',
      facebook: shop.social.facebook ?? '',
      youtube: shop.social.youtube ?? '',
      linkedin: shop.social.linkedin ?? '',
    },
  });
  const { register, handleSubmit, formState, control } = form;
  const [instagram, facebook, youtube, linkedin] = useWatch({ control, name: ['instagram', 'facebook', 'youtube', 'linkedin'] });
  useEffect(() => {
    const link = (v: string | null | undefined) => v?.trim() || null;
    onDraft?.({ social: { instagram: link(instagram), facebook: link(facebook), youtube: link(youtube), linkedin: link(linkedin) } });
  }, [onDraft, instagram, facebook, youtube, linkedin]);
  return (
    <form
      noValidate
      className="flex flex-col gap-4 sm:gap-5"
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSubmit(v);
        } catch (e) {
          applyServerError(form, e);
        }
      })}
    >
      <FormSection title="Social links" subtitle="Paste your page links. They show as icons on your shop page; leave a box empty to hide that icon.">
      {FIELDS.map(({ name, label, placeholder, icon: Icon }) => (
        <Field key={name} label={label} optional error={formState.errors[name]?.message}>
          {(p) => (
            <Input
              {...p}
              icon={<Icon />}
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder={placeholder}
              maxLength={SOCIAL_LINK_MAX_LENGTH}
              {...register(name)}
            />
          )}
        </Field>
      ))}
      </FormSection>
      <FormError errors={formState.errors} />
      <StepActions busy={formState.isSubmitting} submitLabel="Save" />
    </form>
  );
}
