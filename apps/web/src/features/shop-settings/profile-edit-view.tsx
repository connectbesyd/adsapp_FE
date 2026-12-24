'use client';

import { type Category, type OwnerShop, type ShopBasicsInput, type ShopContactInput, type ShopLocationInput, type ShopPhotosInput, type ShopSocialInput } from '@adsapp/shared';
import { Card, Notice, Tabs } from '@adsapp/ui';
import { type ReactNode, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { SocialLinksForm } from './social-links-form';
import { type ShopDraft, ShopPreviewFold, ShopPreviewPanel } from '@/features/shop-setup/shop-preview';
import { BasicsStep, ContactStepForm, LocationStep, PhotosStep, StepNoteContext, type Upload } from '@/features/shop-setup/wizard-steps';

type Section = 'basics' | 'location' | 'photos' | 'contact' | 'social';

/** One line under the preview: what this tab changes on the shop page. */
const TIPS: Record<Section, string> = {
  basics: 'Your description is cut to 2 lines on cards in the feed. Put the most important words first.',
  location: 'Directions on your page take customers to this pin.',
  photos: 'The banner goes across the top of your page. Without one, the shop-front photo is used.',
  contact: 'Your WhatsApp and landline become the buttons under your shop card.',
  social: 'Each link shows as an icon under your shop card.',
};

/** Shop profile (S-02): the wizard's forms, editing the live shop, with the shop page beside them. Owner only. */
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
  // Each open tab's unsaved values; the preview shows them all on top of the saved shop.
  const [drafts, setDrafts] = useState<Partial<Record<Section, ShopDraft>>>({});
  // Made once, so each form's preview effect doesn't rerun on every render.
  const [onDraft] = useState(() => {
    const draftFor = (s: Section) => (d: ShopDraft) => setDrafts((prev) => ({ ...prev, [s]: d }));
    return { basics: draftFor('basics'), location: draftFor('location'), photos: draftFor('photos'), contact: draftFor('contact'), social: draftFor('social') };
  });
  const draft: ShopDraft = Object.assign({}, ...Object.values(drafts));
  const open = (s: Section) => {
    setSection(s);
    setOpened((prev) => (prev.has(s) ? prev : new Set([...prev, s])));
  };
  const pane = (s: Section, node: ReactNode) => opened.has(s) && <div hidden={section !== s}>{node}</div>;
  const suspended = shop.statusCard.status === 'suspended';

  return (
    <StepNoteContext value="Changes show on your shop page as soon as you save.">
      <div className="flex flex-col gap-4 sm:gap-6">
        <PageHeader title="Shop profile" subtitle="This is how customers find you and get in touch." />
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
        <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
          <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
            <ShopPreviewFold shop={shop} draft={draft} tip={TIPS[section]} />
            <fieldset disabled={suspended} className="contents">
              {pane('basics', <BasicsStep shop={shop} categories={categories} upload={upload} onSubmit={onSaveBasics} onDraft={onDraft.basics} submitLabel="Save" />)}
              {pane(
                'location',
                <div className="flex flex-col gap-4 sm:gap-5">
                  <Notice tone="info">Moving the pin can change your shop's area. Adsapp's team sees location changes.</Notice>
                  <LocationStep shop={shop} onSubmit={onSaveLocation} onDraft={onDraft.location} submitLabel="Save" />
                </div>,
              )}
              {pane('photos', <PhotosStep shop={shop} upload={upload} onSubmit={onSavePhotos} onDraft={onDraft.photos} submitLabel="Save" />)}
              {pane('contact', <ContactStepForm shop={shop} ownerPhone={ownerPhone} onSubmit={onSaveContact} onDraft={onDraft.contact} submitLabel="Save" />)}
              {pane('social', <SocialLinksForm shop={shop} onSubmit={onSaveSocial} onDraft={onDraft.social} />)}
            </fieldset>
          </div>
          <ShopPreviewPanel shop={shop} draft={draft} tip={TIPS[section]} />
        </div>
      </div>
    </StepNoteContext>
  );
}
