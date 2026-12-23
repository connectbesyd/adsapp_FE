'use client';

import { Button, Card, EmptyState, ErrorState, Skeleton } from '@adsapp/ui';
import { LogIn } from 'lucide-react';
import { Store } from '@/components/solid-icons';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/page-header';
import { RequireUser } from '@/components/require-user';
import { useLoginGate } from '@/features/auth/login-gate';
import { CreatorApplyForm } from '@/features/creators/creator-apply-form';
import {
  CreatorDashboardSkeleton,
  CreatorDashboardView,
  type Days,
} from '@/features/creators/creator-dashboard';
import {
  CreatorClosedState,
  CreatorIntro,
  CreatorPending,
  CreatorsClosed,
  LastRejection,
} from '@/features/creators/creator-status';
import { useUserSession } from '@/lib/session';
import { useCreatorActions, useCreatorDashboard, useMyCreator } from '@/queries/community';

/**
 * The creator programme (CR-01 – CR-03): apply, see the decision, then the
 * Creator dashboard. Customer accounts only; the API decides every state.
 */
export default function CreatorPage() {
  const session = useUserSession();
  const { openLogin } = useLoginGate();
  // Guests see what the programme is and log in to apply, on this same page.
  if (session.status === 'anonymous')
    return (
      <Shell subtitle="For local YouTube creators">
        <CreatorIntro />
        <Card>
          <EmptyState
            icon={<LogIn className="size-6" aria-hidden />}
            title="Log in to apply"
            body="Use your customer mobile number. The application form opens here after you log in."
            action={<Button onClick={() => openLogin()}>Log in</Button>}
          />
        </Card>
      </Shell>
    );
  return (
    <RequireUser what="the creator programme" title="Creator programme">
      <CreatorScreen />
    </RequireUser>
  );
}

function CreatorScreen() {
  const session = useUserSession();
  const me = useMyCreator();
  const actions = useCreatorActions();
  const [days, setDays] = useState<Days>(30);
  const approved = me.data?.state === 'approved';
  const dashboard = useCreatorDashboard(days, approved);

  if (session.user?.role === 'owner')
    return (
      <Shell>
        <CreatorIntro />
        <Card>
          <EmptyState
            icon={<Store className="size-6" aria-hidden />}
            title="You're logged in with a shop account"
            body="Creators apply with a customer account. Log out, then log in with a mobile number that isn't a shop's to see the application form. Your shop can still post its own videos from the dashboard."
            action={
              <Link href="/shop/videos" className="text-primary-ink font-semibold hover:underline">
                Shop videos
              </Link>
            }
          />
        </Card>
      </Shell>
    );
  if (me.isPending)
    return (
      <Shell>
        <Skeleton className="h-72" />
      </Shell>
    );
  if (me.isError)
    return (
      <Shell>
        <Card>
          <ErrorState onRetry={() => void me.refetch()} />
        </Card>
      </Shell>
    );

  const m = me.data;
  if (approved)
    return (
      <Shell title="Creator dashboard">
        {dashboard.isPending ? (
          <CreatorDashboardSkeleton />
        ) : dashboard.isError ? (
          <Card>
            <ErrorState onRetry={() => void dashboard.refetch()} />
          </Card>
        ) : (
          <CreatorDashboardView
            data={dashboard.data}
            days={days}
            onDays={setDays}
            onSaveProfile={async (b) => void (await actions.updateProfile(b))}
          />
        )}
      </Shell>
    );
  if (m.state === 'pending')
    return (
      <Shell>
        <CreatorPending
          me={m}
          onWithdraw={async () => {
            await actions.withdraw();
            toast.success('Application withdrawn');
          }}
        />
      </Shell>
    );
  if (m.state === 'blocked' || m.state === 'revoked' || (m.state === 'rejected' && m.reapplyAt))
    return (
      <Shell>
        <CreatorClosedState me={m} />
      </Shell>
    );
  if (!m.enabled)
    return (
      <Shell>
        <CreatorsClosed />
      </Shell>
    );
  return (
    <Shell subtitle="For local YouTube creators">
      <LastRejection me={m} />
      <CreatorIntro minSubscribers={m.minSubscribers} />
      <CreatorApplyForm
        minSubscribers={m.minSubscribers}
        upload={actions.uploadScreenshot}
        onApply={async (body) => {
          await actions.apply(body);
          toast.success('Application sent');
          window.scrollTo({ top: 0 });
        }}
      />
    </Shell>
  );
}

function Shell({
  title = 'Creator programme',
  subtitle,
  children,
}: {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        back={{ href: '/profile', label: 'Back to profile' }}
      />
      {children}
    </div>
  );
}
