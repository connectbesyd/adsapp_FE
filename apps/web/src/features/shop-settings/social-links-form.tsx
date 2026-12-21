'use client';

import { type OwnerShop, SOCIAL_LINK_MAX_LENGTH, type ShopSocialInput, shopSocialSchema } from '@adsapp/shared';
import { Button, Field, Input } from '@adsapp/ui';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { type ComponentType, type SVGProps } from 'react';
import { useForm } from 'react-hook-form';
import { FacebookIcon, InstagramIcon, LinkedinIcon, YoutubeIcon } from '@/components/brand-icons';
import { FormError } from '@/components/form-error';
import { applyServerError } from '@/lib/forms';

const FIELDS: { name: keyof ShopSocialInput; label: string; placeholder: string; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { name: 'instagram', label: 'Instagram', placeholder: 'instagram.com/yourshop', icon: InstagramIcon },
  { name: 'facebook', label: 'Facebook', placeholder: 'facebook.com/yourshop', icon: FacebookIcon },
  { name: 'youtube', label: 'YouTube', placeholder: 'youtube.com/@yourshop', icon: YoutubeIcon },
  { name: 'linkedin', label: 'LinkedIn', placeholder: 'linkedin.com/company/yourshop', icon: LinkedinIcon },
];

/**
 * Social links (PUT /shop/social): icons on the shop page. All optional; an
 * empty box removes that icon. The server checks each link is that platform's.
 */
export function SocialLinksForm({ shop, onSubmit }: { shop: OwnerShop; onSubmit: (v: ShopSocialInput) => Promise<void> }) {
  const form = useForm<ShopSocialInput>({ mode: 'onBlur', reValidateMode: 'onBlur',
    resolver: standardSchemaResolver(shopSocialSchema),
    defaultValues: {
      instagram: shop.social.instagram ?? '',
      facebook: shop.social.facebook ?? '',
      youtube: shop.social.youtube ?? '',
      linkedin: shop.social.linkedin ?? '',
    },
  });
  const { register, handleSubmit, formState } = form;
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSubmit(v);
        } catch (e) {
          applyServerError(form, e);
        }
      })}
    >
      <p className="text-muted text-sm">Paste your page links. They show as icons on your shop page; leave a box empty to hide that icon.</p>
      {FIELDS.map(({ name, label, placeholder, icon: Icon }) => (
        <Field key={name} label={label} optional error={formState.errors[name]?.message}>
          {(p) => (
            <div className="relative">
              <Icon className="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
              <Input
                {...p}
                type="url"
                inputMode="url"
                autoComplete="url"
                placeholder={placeholder}
                maxLength={SOCIAL_LINK_MAX_LENGTH}
                className="pl-12"
                {...register(name)}
              />
            </div>
          )}
        </Field>
      ))}
      <FormError errors={formState.errors} />
      <Button type="submit" loading={formState.isSubmitting} className="self-start">
        Save
      </Button>
    </form>
  );
}
