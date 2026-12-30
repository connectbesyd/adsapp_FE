'use client';

import { useState } from 'react';
import { useDebounced } from '@/components/place-search';
import { RedeemView } from '@/features/redeem/redeem-view';
import { RedemptionsList } from '@/features/redeem/redemptions-list';
import { useRedeem, useRedemptionHistory } from '@/queries/shop';

/** Redeem space (S-13): preview, then one-tap redeem; every redemption under it, searched on the server. */
export default function RedeemPage() {
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  // The page belongs to the search it was picked in, so a new search starts at page 1.
  const [picked, setPicked] = useState({ q: '', page: 1 });
  const history = useRedemptionHistory({ q, page: picked.q === q ? picked.page : 1 });
  const { preview, redeem } = useRedeem();
  return (
    <RedeemView
      todayCount={history.data?.todayCount}
      onPreview={preview}
      onRedeem={redeem}
      history={
        <RedemptionsList
          data={history.data}
          error={history.isError}
          onRetry={() => void history.refetch()}
          search={search}
          onSearch={setSearch}
          onPage={(page) => setPicked({ q, page })}
          fetching={history.isPlaceholderData || q !== search}
        />
      }
    />
  );
}
