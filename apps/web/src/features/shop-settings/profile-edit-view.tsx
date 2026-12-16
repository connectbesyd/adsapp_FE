'use client';

import { type Category, type OwnerShop, type ShopBasicsInput, type ShopContactInput, type ShopLocationInput, type ShopPhotosInput, type ShopSocialInput } from '@adsapp/shared';
import { Card, Notice, Tabs } from '@adsapp/ui';
import { type ReactNode, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { SocialLinksForm } from './social-links-form';
import { BasicsStep, ContactStepForm, LocationStep, PhotosStep, type Upload } from '@/features/shop-setup/wizard-steps';

type Section = 'basics' | 'location' | 'photos' | 'contact' | 'social';

/** Shop profile (S-02): the wizard's forms, editing the live shop. Owner only. */
export function ProfileEditView({
  shop,
  categories,
  ownerPhone,
  upload,
  onSaveBasics,
  onSaveLocation,
  onSavePhotos,
  onSaveContact,
  onSaveSocial,
}: {
  shop: OwnerShop;
  categories: Category[];
  ownerPhone: string | null;
  upload: Upload;
  onSaveBasics: (v: ShopBasicsInput) => Promise<void>;
  onSaveLocation: (v: ShopLocationInput) => Promise<void>;
  onSavePhotos: (v: ShopPhotosInput) => Promise<void>;
  onSaveContact: (v: ShopContactInput) => Promise<void>;
  onSaveSocial: (v: ShopSocialInput) => Promise<void>;
}) {
  const [section, setSection] = useState<Section>('basics');
  // A section stays mounted (hidden) once opened, so switching tabs doesn't throw away unsaved edits.
  const [opened, setOpened] = useState<ReadonlySet<Section>>(() => new Set(['basics']));
  const open = (s: Section) => {
    setSection(s);
    setOpened((prev) => (prev.has(s) ? prev : new Set([...prev, s])));
  };
  const pane = (s: Section, node: ReactNode) => opened.has(s) && <div hidden={section !== s}>{node}</div>;
  const suspended = shop.statusCard.status === 'suspended';

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Shop profile" subtitle="Changes show on your shop page right away." />
      {suspended && <Notice tone="danger">Your shop is suspended, so its profile can't be changed. Contact support.</Notice>}
      <Card className="px-4 pt-1 sm:px-5">
        <Tabs<Section>
          label="Profile sections"
          className="border-none"
          value={section}
          onChange={open}
          items={[
            { value: 'basics', label: 'Basics' },
            { value: 'location', label: 'Location' },
            { value: 'photos', label: 'Photos' },
            { value: 'contact', label: 'Hours & contact' },
            { value: 'social', label: 'Social links' },
          ]}
        />
      </Card>
      <Card className="p-4 sm:p-6">
        <fieldset disabled={suspended} className="contents">
          {pane('basics', <BasicsStep shop={shop} categories={categories} upload={upload} onSubmit={onSaveBasics} submitLabel="Save" />)}
          {pane(
            'location',
            <>
              <Notice tone="info" className="mb-4">Moving the pin can change your shop's area. Adsapp's team sees location changes.</Notice>
              <LocationStep shop={shop} onSubmit={onSaveLocation} submitLabel="Save" />
            </>,
          )}
          {pane('photos', <PhotosStep shop={shop} upload={upload} onSubmit={onSavePhotos} submitLabel="Save" />)}
          {pane('contact', <ContactStepForm shop={shop} ownerPhone={ownerPhone} onSubmit={onSaveContact} submitLabel="Save" />)}
          {pane('social', <SocialLinksForm shop={shop} onSubmit={onSaveSocial} />)}
        </fieldset>
      </Card>
    </div>
  );
}
