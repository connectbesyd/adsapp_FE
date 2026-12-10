'use client';

import { Spinner } from '@adsapp/ui';
import { toast } from 'sonner';
import { ItemsView } from '@/features/items/items-view';
import { uploadCatalogMedia, useItemActions, useItems, useShopCtx } from '@/queries/shop';

/** Store items (S-06, S-07). `itemsEnabled` comes from the server. */
export default function ItemsPage() {
  const { client, role } = useShopCtx();
  const items = useItems();
  const { save, importRows } = useItemActions();
  if (items.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  return (
    <ItemsView
      items={items.data?.items ?? []}
      itemsEnabled={items.data?.itemsEnabled ?? false}
      isOwner={role === 'owner'}
      upload={(f, p) => uploadCatalogMedia(client, 'item', f, p)}
      onSave={async (v, id) => {
        await save(v, id);
        toast.success('Item saved');
      }}
      onImport={importRows}
    />
  );
}
