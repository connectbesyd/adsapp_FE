'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type CreatorCodeResult } from '@adsapp/shared';
import { Button, Card, EmptyState, ErrorState, Notice, Skeleton } from '@adsapp/ui';
import { Coins, Gift } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { useUserSession } from '@/lib/session';
import { useCodeLanding, useEnterCreatorCode, useMyCreatorCode } from '@/queries/community';

/**
 * A creator's sign-up link (CR-07): GET /c/:code says whether the code works,
 * whose it is and the coins it gives. "Join" opens the login (a new account
 * is made on first login), then POST /me/creator-code. The server decides
 * who may still use a code.
 */
export default function CodeLandingPage() {
  const { code } = useParams<{ code: string }>();
  const landing = useCodeLanding(code);
  const session = useUserSession();
  const mine = useMyCreatorCode();
  const enter = useEnterCreatorCode();
  const { requireLogin } = useLoginGate();
  const [result, setResult] = useState<CreatorCodeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function use(c: string) {
    setBusy(true);
    setError(null);
    try {
      setResult(await enter(c));
    } catch (e) {
      setError(isApiError(e, 'FORBIDDEN') ? 'Creator codes are for customer accounts, not shop accounts.' : errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (landing.isPending) return <Skeleton className="mx-auto h-64 w-full max-w-md" />;
  if (landing.isError) {
    return (
      <Card className="mx-auto w-full max-w-md">
        <ErrorState onRetry={() => void landing.refetch()} />
      </Card>
    );
  }
  const l = landing.data;
  if (!l.valid || !l.code) {
    return (
      <Card className="mx-auto w-full max-w-md">
        <EmptyState
          icon={<Gift className="size-6" />}
          title="This code isn’t working"
          body="It may be switched off or mistyped. You can still use Adsapp without one."
          action={<Link href="/" className="font-semibold text-primary-ink hover:underline">See offers near you</Link>}
        />
      </Card>
    );
  }

  const owner = session.user?.role === 'owner';
  const cannot = session.status === 'authenticated' && !owner && mine.data && !mine.data.canEnterCreatorCode;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 pt-4 sm:pt-0">
      <Card className="flex flex-col items-center gap-3 p-6 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
          <Coins className="size-8" aria-hidden />
        </span>
        <h1 className="text-xl font-semibold sm:text-2xl">{l.creatorName} invited you to Adsapp</h1>
        <p className="text-muted">
          Join with the code <strong className="font-mono text-ink">{l.code}</strong> and get <strong className="text-ink">{l.coins} coins</strong> once your phone number is verified.
        </p>
        {result ? (
          <Notice tone="success" title={result.status === 'credited' ? `${result.coins} coins added` : 'Code saved'}>
            {result.status === 'credited' ? `Thanks for joining with ${result.creatorName}’s code.` : `Verify your phone number in your profile to get ${result.coins} coins.`}
          </Notice>
        ) : owner ? (
          <Notice tone="info">Creator codes are for customer accounts. Shop accounts don’t collect coins.</Notice>
        ) : cannot ? (
          <Notice tone="info">This account can’t use a creator code: codes are for new accounts, once each.</Notice>
        ) : (
          <Button size="lg" className="w-full" loading={busy || (session.status === 'authenticated' && mine.isPending)} onClick={() => requireLogin(() => void use(l.code!), `Log in or sign up to use ${l.creatorName}’s code.`)}>
            {session.status === 'authenticated' ? 'Use this code' : 'Join with this code'}
          </Button>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {result && (
          <Link href="/profile/coins" className="font-semibold text-primary-ink hover:underline">
            See my coins
          </Link>
        )}
      </Card>
      <p className="text-center text-sm text-muted">Coins can’t be bought, sold or cashed out. Each phone number gets a sign-up bonus once.</p>
    </div>
  );
}
