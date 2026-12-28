import { Card, Notice } from '@adsapp/ui';
import { type Metadata } from 'next';
import { PageHeader } from '@/components/page-header';

export const metadata: Metadata = { title: 'Privacy policy' };

/** U-20. The legal text comes from the company (PRD §10); this is the page frame. */
export default function PrivacyPage() {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Privacy policy" />
      <Card className="flex flex-col gap-4 p-5 text-sm leading-relaxed sm:p-8">
        <Notice tone="warning">Draft: the final policy comes from the company's legal review before launch.</Notice>
        <h2 className="text-base font-semibold">What we keep</h2>
        <p>Your phone or email (to log in), your name if you add it, saved locations, shops you follow, coupons you claim and orders you place. We never collect Aadhaar.</p>
        <h2 className="text-base font-semibold">Your location</h2>
        <p>When you browse, your location stays on your device and is sent only to find nearby shops for that request. We don't store it unless you save a location, or ask us to tell you when a shop near you starts taking tokens. For that we keep only the rough area, and delete it once we have told you, when you turn it off, or after 90 days.</p>
        <p className="text-muted">
          Place names:{' '}
          <a className="underline" href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>{' '}
          (
          <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>
          , adapted).
        </p>
        <h2 className="text-base font-semibold">What shops see</h2>
        <p>A shop sees your phone number only on orders you place with it. At the counter it sees only your first name.</p>
        <h2 className="text-base font-semibold">Deleting your data</h2>
        <p>You can delete your account from Profile at any time (Digital Personal Data Protection Act, 2023).</p>
        <h2 className="text-base font-semibold">Grievance officer</h2>
        <p>Name and contact to be published before launch, as required by the IT Rules.</p>
      </Card>
    </div>
  );
}
