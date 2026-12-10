'use client';

import { Spinner } from '@adsapp/ui';
import { PlacesView } from '@/features/setup/setup-views';
import { adminApi } from '@/lib/api';
import { useAct, usePlaces } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Cities, areas and categories (A-10). */
export default function PlacesPage() {
  const { cities, areas, categories } = usePlaces();
  const role = useAdminRole()!;
  const act = useAct();
  if (cities.isPending || areas.isPending || categories.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  return (
    <PlacesView
      cities={cities.data ?? []}
      areas={areas.data ?? []}
      categories={categories.data ?? []}
      role={role}
      onSaveArea={async (v, id) => void (await act(() => (id ? adminApi.put(`/admin/areas/${id}`, v) : adminApi.post('/admin/areas', v)), ['areas', 'cities'], 'Area saved'))}
      onToggleArea={async (a) =>
        void (await act(() => adminApi.put(`/admin/areas/${a.id}`, { cityId: a.cityId, name: a.name, slug: a.slug, lat: a.lat, lng: a.lng, radiusM: a.radiusM, isActive: !a.isActive }), ['areas'], a.isActive ? 'Area switched off' : 'Area switched on'))
      }
      onToggleCategory={async (c) =>
        void (await act(() => adminApi.put(`/admin/categories/${c.id}`, { name: c.name, slug: c.slug, icon: c.icon, sortOrder: c.sortOrder, isActive: !c.isActive }), ['admin-categories'], c.isActive ? 'Category switched off' : 'Category switched on'))
      }
    />
  );
}
