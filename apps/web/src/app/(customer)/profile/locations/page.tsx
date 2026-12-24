'use client';

import { Spinner } from '@adsapp/ui';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { LocationsView } from '@/features/profile/locations-view';
import { useDeleteLocation, useLocations, useSaveLocation } from '@/queries/account';

/** Saved locations (U-02, U-18). */
export default function LocationsPage() {
  return (
    <RequireUser what="your saved locations" title="Saved locations">
      <Locations />
    </RequireUser>
  );
}

function Locations() {
  const params = useSearchParams();
  const list = useLocations();
  const save = useSaveLocation();
  const del = useDeleteLocation();
  if (list.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  return (
    <LocationsView
      locations={list.data?.locations ?? []}
      startAdding={params.get('add') === '1'}
      onSave={async (v, id) => {
        await save.mutateAsync({ v, id });
        toast.success('Location saved');
      }}
      onDelete={async (id) => void (await del.mutateAsync(id))}
    />
  );
}
