'use client';

import { errorMessage } from '@adsapp/api';
import { saveStateSchema } from '@adsapp/shared';
import { type InfiniteData, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { type SavedList, type SavedTab, SavedView } from '@/features/profile/saved-view';
import { userApi } from '@/lib/api';
import { useSavedOffers, useSavedShops } from '@/queries/account';

/** Saved offers and shops (U-39). */
export default function SavedPage() {
  return (
    <RequireUser what="what you saved" title="Saved">
      <Saved />
    </RequireUser>
  );
}

type Paged<T> = {
  data?: InfiniteData<{ items: T[] }>;
  isPending: boolean;
  isError: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
  refetch: () => unknown;
};

function listOf<T>(q: Paged<T>): SavedList<T> {
  return {
    items: q.data?.pages.flatMap((p) => p.items) ?? [],
    pending: q.isPending && !q.isError,
    error: q.isError,
    hasMore: q.hasNextPage,
    loadingMore: q.isFetchingNextPage,
    onMore: () => void q.fetchNextPage(),
    onRetry: () => void q.refetch(),
  };
}

function Saved() {
  const [tab, setTab] = useState<SavedTab>('offers');
  const offers = useSavedOffers();
  const shops = useSavedShops();
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  function remove(kind: SavedTab, id: string) {
    setBusyId(id);
    userApi
      .delete(`/${kind}/${id}/save`, { schema: saveStateSchema })
      .then(() => {
        // Drop the row at once, then reload the loaded pages: the list is paged by
        // offset, so without that the next page would skip the row that moved up.
        qc.setQueriesData<InfiniteData<{ items: { offer?: { id: string }; id?: string }[] }>>(
          { queryKey: ['saved', kind] },
          (data) =>
            data && {
              ...data,
              pages: data.pages.map((p) => ({
                ...p,
                items: p.items.filter((i) => (i.offer?.id ?? i.id) !== id),
              })),
            },
        );
        // The bookmark on cards and pages shows the change too.
        for (const key of ['feed', 'shop', 'offer']) void qc.invalidateQueries({ queryKey: [key] });
        void qc.invalidateQueries({ queryKey: ['saved', kind] });
      })
      .catch((e: unknown) => toast.error(errorMessage(e)))
      .finally(() => setBusyId(null));
  }

  return (
    <SavedView
      tab={tab}
      onTab={setTab}
      offers={listOf(offers)}
      shops={listOf(shops)}
      busyId={busyId}
      onRemoveOffer={(o) => remove('offers', o.offer.id)}
      onRemoveShop={(s) => remove('shops', s.id)}
    />
  );
}
