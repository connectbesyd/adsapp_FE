'use client';

import { type CoinsPage, type CoinTransaction, type CreatorCodeResult, type MyCreatorCode } from '@adsapp/shared';
import { Button, Card, EmptyState, ErrorState, Notice, Skeleton } from '@adsapp/ui';
import { Coins } from '@/components/solid-icons';
import Link from 'next/link';
import { toast } from 'sonner';
import { PageHeader } from '@/components/page-header';
import { When } from '@/components/when';
import { ago, rupees } from '@/lib/format';
import { CodeEntryCard } from './code-entry';

const REASON: Record<CoinTransaction['reason'], string> = {
  signup_bonus: 'Sign-up bonus',
  voided: 'Taken back',
  admin_adjustment: 'Adjusted by Adsapp',
};

/**
 * Coins (CR-08, CR-09): balance, what it's worth, a bonus waiting for a
 * verified phone, the code entry while the account may still use one, and
 * the history (cursor paged). Coins can't be bought, sold or cashed out.
 */
export function CoinsView({
  pages,
  state,
  onRetry,
  hasMore,
  loadingMore,
  onLoadMore,
  code,
  onEnterCode,
  hasPhone,
}: {
  pages: CoinsPage[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  code: MyCreatorCode | null;
  onEnterCode: (code: string) => Promise<CreatorCodeResult>;
  hasPhone: boolean;
}) {
  const first = pages[0];
  const history = pages.flatMap((p) => p.history);
  const pending = code?.creatorBonusPending ?? first?.creatorBonusPending ?? null;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Coins" subtitle="Coins come from creator codes. They can’t be bought, sold or cashed out." back={{ href: '/profile', label: 'Profile' }} />
      {state === 'loading' ? (
        <Skeleton className="h-32" />
      ) : state === 'error' || !first ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : (
        <>
          <Card className="flex items-center gap-4 p-4 sm:p-[18px]">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
              <Coins className="size-7" aria-hidden />
            </span>
            <div>
              <p className="text-3xl font-semibold tabular-nums">{first.balance.toLocaleString('en-IN')}</p>
              <p className="text-sm text-muted">
                coins · worth {rupees(first.valuePaise)} ({Math.round(100 / Math.max(1, first.coinValuePaise))} coins = ₹1)
              </p>
            </div>
          </Card>
          {pending && (
            <Notice tone="info" title={`${pending.coins} coins from ${pending.creatorName} are waiting`} action={!hasPhone && <Link href="/profile" className="font-semibold underline">Add phone</Link>}>
              {hasPhone ? 'They arrive in a few minutes.' : 'Add and verify your mobile number to get them. Each number gets a sign-up bonus once.'}
            </Notice>
          )}
          {code?.canEnterCreatorCode && (
            <CodeEntryCard
              enterBy={code.enterBy}
              onEnter={onEnterCode}
              onDone={(r) =>
                toast.success(r.status === 'credited' ? `${r.coins} coins added from ${r.creatorName}` : `Code saved. Verify your phone to get ${r.coins} coins from ${r.creatorName}.`)
              }
            />
          )}
          <Card className="flex flex-col p-4 sm:p-[18px]">
            <h2 className="mb-2 font-semibold">History</h2>
            {history.length === 0 ? (
              <EmptyState icon={<Coins className="size-6" />} title="No coins yet" body="Sign up with a creator’s code to get coins." />
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {history.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-medium break-words">{t.description || REASON[t.reason]}</p>
                      <p className="text-sm text-muted">
                        <When>{ago(t.createdAt)}</When> · balance {t.balanceAfter.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <span className={`shrink-0 font-semibold tabular-nums ${t.amount < 0 ? 'text-danger' : 'text-success'}`}>
                      {t.amount > 0 ? '+' : ''}
                      {t.amount.toLocaleString('en-IN')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {hasMore && (
              <Button variant="outline" className="mt-3 self-center" loading={loadingMore} onClick={onLoadMore}>
                Load more
              </Button>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
