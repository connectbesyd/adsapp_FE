'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type OwnerShop, type ShopBasicsInput, type ShopStatusCard } from '@adsapp/shared';
import { Card, cn, EmptyState, ErrorState, IconButton, Spinner } from '@adsapp/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ScanQrCode } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ShopQrSheet } from '@/features/shop-page/shop-qr-sheet';
import { PublishStep } from '@/features/shop-setup/publish-step';
import { ReferralStep } from '@/features/shop-setup/referral-step';
import { type ShopDraft, ShopPreviewFold, ShopPreviewPanel } from '@/features/shop-setup/shop-preview';
import { BasicsStep, ContactStepForm, LocationStep, PhotosStep } from '@/features/shop-setup/wizard-steps';
import { userApi } from '@/lib/api';
import { type ReferralAnswer, readReferral, saveReferral } from '@/lib/referral-answer';
import { useUserSession } from '@/lib/session';
import { useCategories } from '@/queries/browse';
import { uploadShopMedia } from '@/queries/shop';

const STEPS = ['Basics', 'Location', 'Photos', 'Timings and contact', 'Preview and publish'];
/** Short names for the step bar. */
const STEP_TABS = ['Basics', 'Location', 'Photos', 'Hours & contact', 'Publish'];
/** One line under the preview: what this step changes on the shop page. */
const TIPS: ReactNode[] = [
  'Your description is cut to 2 lines on cards in the feed. Put the most important words first.',
  'Directions on your page take customers to this pin.',
  'Your first photo goes across the top of your page.',
  'Your WhatsApp and landline become the buttons under your shop card.',
  'This is your shop page once it goes live. Offers and items you add show below it.',
];

/** The five steps in a row; once the shop exists, any step can be opened. */
function StepBar({ step, canJump }: { step: number; canJump: boolean }) {
  return (
    <Card className="overflow-x-auto px-2 sm:px-3">
      <ol className="flex min-w-max gap-1">
        {STEP_TABS.map((label, i) => {
          const n = i + 1;
          const here = n === step;
          const done = n < step;
          const body = (
            <>
              <span
                className={cn(
                  'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  here ? 'bg-primary text-white' : done ? 'bg-success-soft text-success' : 'bg-subtle text-muted',
                )}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : n}
              </span>
              {label}
            </>
          );
          const cls = cn(
            'flex min-h-12 items-center gap-2 border-b-2 px-2.5 text-sm font-semibold whitespace-nowrap sm:px-3',
            here ? 'border-primary text-primary-ink' : 'text-muted border-transparent',
          );
          return (
            <li key={label}>
              {canJump && !here ? (
                <Link href={`/shop/setup/${n}`} className={cn(cls, 'hover:text-ink')}>
                  {body}
                  {done && <span className="sr-only"> (done)</span>}
                </Link>
              ) : (
                <span className={cls} aria-current={here ? 'step' : undefined}>
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/**
 * Shop details wizard (S-02): saved on the server after every step. Before step 1 creates the
 * shop, the referral code is asked once (ReferralStep). From then on the shop's QR code is behind
 * the round button beside the title; it doesn't open by itself (owner, 25 Dec 2026).
 */
export default function SetupStepPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const session = useUserSession();
  const step = Math.min(5, Math.max(1, Number(useParams<{ step: string }>().step) || 1));
  const categories = useCategories();
  const [qrOpen, setQrOpen] = useState(false);
  const [referral, setReferral] = useState(readReferral);
  const [askReferral, setAskReferral] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  // The open step's unsaved values, for the live preview; another step's are dropped.
  const [draft, setDraft] = useState<{ step: number; v: ShopDraft }>({ step, v: {} });
  const onDraft = useCallback((v: ShopDraft) => setDraft({ step, v }), [step]);
  const live = draft.step === step ? draft.v : {};
  const shop = useQuery({
    queryKey: ['owner-shop', 'setup', session.user?.id],
    enabled: session.user?.role === 'owner',
    retry: false,
    queryFn: async () => {
      try {
        return await userApi.get<OwnerShop>('/shop', { schema: 'ownerShopSchema' });
      } catch (e) {
        if (isApiError(e, 'SHOP_NOT_SET_UP')) return null; // step 1 creates it
        throw e;
      }
    },
  });

  useEffect(() => {
    if (session.status === 'anonymous') router.replace('/shop/login?next=/shop/setup/1');
  }, [session.status, router]);
  // Every later step needs the shop from step 1 (redirected in an effect, never while rendering).
  const needsStep1 = shop.isSuccess && shop.data === null && step > 1;
  useEffect(() => {
    if (needsStep1) router.replace('/shop/setup/1');
  }, [needsStep1, router]);

  const go = (n: number) => router.push(`/shop/setup/${n}`);
  const saved = async (s: OwnerShop, next: number) => {
    qc.setQueryData(['owner-shop', 'setup', session.user?.id], s);
    void qc.invalidateQueries({ queryKey: ['owner-shop'] });
    go(next);
  };
  const put = (path: string, next: number) => async (v: unknown) => saved(await userApi.put<OwnerShop>(`/shop/${path}`, v, { schema: 'ownerShopSchema' }), next);
  const upload = (kind: 'logo' | 'photo', f: File, p: (n: number) => void) => uploadShopMedia(userApi, kind, f, p);

  if (session.status !== 'authenticated' || (session.user?.role === 'owner' && shop.isPending)) {
    return <div className="flex justify-center py-24"><Spinner /></div>;
  }
  if (session.user?.role !== 'owner') {
    return (
      <Card>
        <EmptyState title="Register your shop first" body="Shop setup needs an owner account: verify your phone and email." action={<Link href="/shop/signup" className="font-semibold text-primary-ink hover:underline">Register your shop</Link>} />
      </Card>
    );
  }
  if (shop.isError) return <Card><ErrorState onRetry={() => void shop.refetch()} /></Card>;
  const current = shop.data ?? null;
  if (!current && step > 1) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (current && current.statusCard.status !== 'setting_up' && step === 5) {
    return (
      <Card>
        <EmptyState title="Your shop is already published" body="Edit it any time from Shop profile." action={<Link href="/shop" className="font-semibold text-primary-ink hover:underline">Open dashboard</Link>} />
      </Card>
    );
  }

  const userId = session.user.id;
  // Another account's answer (left in this tab) doesn't count.
  const answer = referral?.userId === userId ? referral : null;
  const answered = (a: ReferralAnswer | null) => {
    setReferral(a);
    saveReferral(a);
  };
  if (!current && (!answer || askReferral)) {
    return (
      // The width is on a wrapper: on phones a card's own side margins make it edge to edge.
      <div className="mx-auto w-full max-w-lg">
        <ReferralStep
          code={answer?.code ?? null}
          onDone={(code) => {
            answered({ userId, code });
            setAskReferral(false);
          }}
        />
      </div>
    );
  }

  /** Step 1 of a new shop: creates it, then uploads the logo picked before it existed. */
  async function create(v: ShopBasicsInput, logo: File | null) {
    let made = await userApi.post<OwnerShop>('/shop', { ...v, referralCode: answer?.code ?? null }, { schema: 'ownerShopSchema' });
    answered(null);
    if (logo) {
      try {
        const key = await uploadShopMedia(userApi, 'logo', logo, () => undefined);
        made = await userApi.put<OwnerShop>('/shop/basics', { ...v, logo: key }, { schema: 'ownerShopSchema' });
      } catch (e) {
        // The shop is saved: stay on this step, where the logo can be picked again.
        setLogoError(errorMessage(e));
        toast.error("Your shop is saved, but the logo didn't upload. Pick it again, or continue without it.");
        qc.setQueryData(['owner-shop', 'setup', userId], made);
        void qc.invalidateQueries({ queryKey: ['owner-shop'] });
        return;
      }
    }
    return saved(made, 2);
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex items-start gap-3 px-1">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm font-semibold text-primary-ink">
          Step {step} of {STEPS.length}
        </p>
        <h1 className="text-xl font-bold sm:text-2xl">{STEPS[step - 1]}</h1>
        <p className="text-muted text-sm">This is how customers find you and get in touch.</p>
        {!current && (
          <p className="text-sm">
            {answer?.code && <span className="text-muted">Referral code {answer.code} · </span>}
            <button type="button" className="text-primary-ink min-h-6 font-semibold hover:underline" onClick={() => setAskReferral(true)}>
              {answer?.code ? 'Change' : 'Add a referral code'}
            </button>
          </p>
        )}
      </div>
      {current && (
        <IconButton label="Shop QR code" tone="primary" onClick={() => setQrOpen(true)}>
          <ScanQrCode className="size-5" />
        </IconButton>
      )}
      </div>
      <StepBar step={step} canJump={!!current} />
      <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
      <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
      <ShopPreviewFold key={step} shop={current} draft={live} tip={TIPS[step - 1]} defaultOpen={step === 5} />
      {step === 1 && (
        <BasicsStep
          // A new form once the shop exists: it then edits the saved shop.
          key={current?.id ?? 'new'}
          shop={current}
          logoError={logoError}
          categories={categories.data ?? []}
          upload={upload}
          onDraft={onDraft}
          onSubmit={(v, logo) => {
            setLogoError(null);
            return current ? put('basics', 2)(v) : create(v, logo);
          }}
        />
      )}
      {step === 2 && current && <LocationStep shop={current} onDraft={onDraft} onSubmit={put('location', 3)} onBack={() => go(1)} />}
      {step === 3 && current && <PhotosStep shop={current} upload={upload} onDraft={onDraft} onSubmit={put('photos', 4)} onBack={() => go(2)} onSkip={() => go(4)} />}
      {step === 4 && current && <ContactStepForm shop={current} ownerPhone={session.user.phone} onDraft={onDraft} onSubmit={put('contact', 5)} onBack={() => go(3)} />}
      {step === 5 && current && (
        <PublishStep
          shop={current}
          onBack={() => go(4)}
          onPublish={async () => {
            const card = await userApi.post<ShopStatusCard>('/shop/publish', { acceptTerms: true }, { schema: 'shopStatusCardSchema' });
            void qc.invalidateQueries({ queryKey: ['owner-shop'] });
            toast.success(card.goLiveAt ? `Published! Your shop goes live at ${new Date(card.goLiveAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}.` : 'Published!');
            router.push('/shop');
          }}
        />
      )}
      </div>
      <ShopPreviewPanel shop={current} draft={live} tip={TIPS[step - 1]} />
      </div>
      {current && (
        <ShopQrSheet
          open={qrOpen}
          onClose={() => setQrOpen(false)}
          id={current.id}
          name={current.name}
          slug={current.slug}
          description="Print it for your counter: customers who scan it open your shop. It works once your shop is live, and it never changes."
        />
      )}
    </div>
  );
}
