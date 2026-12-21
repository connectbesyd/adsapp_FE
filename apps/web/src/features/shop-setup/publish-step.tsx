'use client';

import { type OwnerShop } from '@adsapp/shared';
import { Button, Checkbox, Notice, StickyActionBar } from '@adsapp/ui';
import { CheckCircle2, Circle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { errorMessage, isApiError } from '@adsapp/api';
import { MISSING_TEXT } from '@/features/shop-dashboard/status-card';
import { FormSection } from './wizard-steps';

/**
 * Last step (S-02): what's still missing (from the server), shop terms,
 * Publish; the page beside it shows the preview. The shop goes live 1 hour
 * after publishing.
 */
export function PublishStep({ shop, onPublish, onBack }: { shop: OwnerShop; onPublish: () => Promise<void>; onBack: () => void }) {
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missing = shop.statusCard.missing;
  const required = Object.entries(MISSING_TEXT) as [keyof typeof MISSING_TEXT, (typeof MISSING_TEXT)[keyof typeof MISSING_TEXT]][];

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FormSection title="Needed to publish" subtitle={missing.length ? 'Add these, then publish.' : 'All set. Check the preview, then publish.'}>
        <ul className="flex flex-col gap-1.5">
          {required.map(([key, r]) => {
            const done = !missing.includes(key);
            return (
              <li key={key} className="flex items-center gap-2 text-sm">
                {done ? <CheckCircle2 className="size-5 text-success" aria-hidden /> : <Circle className="size-5 text-muted" aria-hidden />}
                <span className={done ? '' : 'text-muted'}>{r.label}</span>
                {!done && (
                  <Link href={`/shop/setup/${r.step}`} className="text-sm font-semibold text-primary-ink hover:underline">
                    Add
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </FormSection>

      <FormSection title="Go live" subtitle="After you publish, your shop goes live in 1 hour. You can add offers, coupons and items while you wait.">
      <Checkbox
        checked={accepted}
        onChange={(e) => setAccepted(e.target.checked)}
        label={
          <>
            I accept the <Link href="/terms" className="font-semibold text-primary-ink underline">shop terms</Link>. My offers are genuine and I will honour them.
          </>
        }
      />
      </FormSection>
      {error && <Notice tone="danger">{error}</Notice>}
      <StickyActionBar className="items-center">
        <p className="text-muted hidden flex-1 text-sm md:block">Customers see your page as shown, once it goes live.</p>
        <Button variant="outline" onClick={onBack} disabled={busy}>
          Back
        </Button>
        <Button
          size="lg"
          className="ml-auto"
          loading={busy}
          disabled={!accepted}
          onClick={() => {
            setBusy(true);
            setError(null);
            onPublish()
              .catch((e: unknown) => {
                const fields = isApiError(e, 'SHOP_INCOMPLETE') ? e.detail<string[]>('missing') : null;
                const labels = fields?.map((f) => MISSING_TEXT[f as keyof typeof MISSING_TEXT]?.label ?? f);
                setError(labels?.length ? `Still missing: ${labels.join(', ')}.` : errorMessage(e));
              })
              .finally(() => setBusy(false));
          }}
        >
          Publish my shop
        </Button>
      </StickyActionBar>
    </div>
  );
}
