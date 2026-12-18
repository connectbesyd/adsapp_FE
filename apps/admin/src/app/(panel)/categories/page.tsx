'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { CategoriesView } from '@/features/setup/setup-views';
import { adminApi } from '@/lib/api';
import { useAct, useCategories } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';

/** Shop categories (A-10). */
export default function CategoriesPage() {
  const categories = useCategories();
  const role = useAdminRole()!;
  const act = useAct();
  if (categories.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (categories.isError) return <Card><ErrorState onRetry={() => void categories.refetch()} /></Card>;
  return (
    <CategoriesView
      categories={categories.data}
      role={role}
      onSave={async (id, v) =>
        void (await act(() => (id ? adminApi.put(`/admin/categories/${id}`, v) : adminApi.post('/admin/categories', v)), ['admin-categories'], id ? 'Category saved' : 'Category added'))
      }
      onSetActive={async (c, active) =>
        void (await act(() => adminApi.put(`/admin/categories/${c.id}`, { name: c.name, slug: c.slug, icon: c.icon, sortOrder: c.sortOrder, isActive: active }), ['admin-categories'], active ? 'Category restored' : 'Category suspended'))
      }
    />
  );
}
