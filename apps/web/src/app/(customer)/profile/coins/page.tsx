'use client';

import { Card, EmptyState } from '@adsapp/ui';
import { Store } from '@/components/solid-icons';
import { RequireUser, stateOf } from '@/components/require-user';
import { CoinsView } from '@/features/coins/coins-view';
import { useUserSession } from '@/lib/session';
import { useCoins, useEnterCreatorCode, useMyCreatorCode } from '@/queries/community';

/** Coins wallet (CR-08, CR-09): GET /me/coins, GET/POST /me/creator-code. Customer accounts only. */
export default function CoinsPage() {
  return (
    <RequireUser what="your coins" title="Coins">
      <Coins />
    </RequireUser>
  );
}

function Coins() {
  const session = useUserSession();
  const coins = useCoins();
  const code = useMyCreatorCode();
  const enter = useEnterCreatorCode();
  if (session.user?.role !== 'user') {
    return (
      <Card>
        <EmptyState icon={<Store className="size-6" />} title="Coins are for customer accounts" body="Shop accounts don’t collect coins from creator codes." />
      </Card>
    );
  }
  return (
    <CoinsView
      pages={coins.data?.pages ?? []}
      state={stateOf(coins)}
      onRetry={() => void coins.refetch()}
      hasMore={!!coins.hasNextPage}
      loadingMore={coins.isFetchingNextPage}
      onLoadMore={() => void coins.fetchNextPage()}
      code={code.data ?? null}
      onEnterCode={enter}
      hasPhone={!!session.user?.phone}
    />
  );
}
