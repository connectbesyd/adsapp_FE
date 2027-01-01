'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useState } from 'react';
import { toast } from 'sonner';
import { useDebounced } from '@/components/place-search';
import { ItemsView } from '@/features/items/items-view';
import {
  searchShopItems,
  uploadCatalogMedia,
  useItemActions,
  useItems,
  useShopCtx,
} from '@/queries/shop';

/** Store items (S-06, S-07). `itemsEnabled` comes from the server; search and chips filter there too. */
export default function ItemsPage() {
  const { client, role } = useShopCtx();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const q = useDebounced(search);
  const items = useItems({ q, category: category ?? undefined });
  const { save, quick, importRows } = useItemActions();
  if (items.isPending)
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  if (items.isError)
    return (
      <Card>
        <ErrorState onRetry={items.refetch} />
      </Card>
    );
  return (
    <ItemsView
      items={items.data?.items ?? []}
      itemsEnabled={items.data?.itemsEnabled ?? false}
      total={items.data?.total ?? 0}
      limit={items.data?.limit ?? 0}
      categories={items.data?.categories ?? []}
      search={search}
      onSearch={setSearch}
      category={category}
      onCategory={setCategory}
      fetching={items.fetching || q !== search}
      more={{ hasMore: items.hasMore, loading: items.loadingMore, onLoad: items.loadMore }}
      isOwner={role === 'owner'}
      upload={(f, p) => uploadCatalogMedia(client, 'item', f, p)}
      searchItems={(text) => searchShopItems(client, text)}
      onSave={async (v, id) => {
        await save(v, id);
        toast.success('Item saved');
      }}
      onQuick={async (id, v) => {
        await quick(id, v);
      }}
      onImport={importRows}
    />
  );
}
