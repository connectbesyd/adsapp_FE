'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { toast } from 'sonner';
import { DeliveryView } from '@/features/shop-settings/delivery-view';
import { useDelivery, useSaveDelivery } from '@/queries/shop';

/** Delivery settings (§4): GET/PUT /shop/delivery. */
export default function DeliveryPage() {
  const settings = useDelivery();
  const save = useSaveDelivery();
  if (settings.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (settings.isError) return <Card><ErrorState onRetry={() => void settings.refetch()} /></Card>;
  return (
    <DeliveryView
      settings={settings.data}
      onSave={async (v) => {
        await save.mutateAsync(v);
        toast.success('Delivery settings saved');
      }}
    />
  );
}
