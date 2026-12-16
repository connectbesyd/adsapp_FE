'use client';

import { ownerShopSchema, type OwnerShop } from '@adsapp/shared';
import { toast } from 'sonner';
import { ProfileEditView } from '@/features/shop-settings/profile-edit-view';
import { useUserSession } from '@/lib/session';
import { useCategories } from '@/queries/browse';
import { uploadShopMedia, useRefreshShop, useShopCtx } from '@/queries/shop';

/** Shop profile (S-02): PUT /shop/basics, /location, /photos, /contact, /social. */
export default function ShopProfilePage() {
  const { client, shop } = useShopCtx();
  const categories = useCategories();
  const refresh = useRefreshShop();
  const owner = useUserSession();
  const put = (step: string) => async (v: unknown) => {
    await client.put<OwnerShop>(`/shop/${step}`, v, { schema: ownerShopSchema });
    await refresh();
    toast.success('Saved');
  };
  return (
    <ProfileEditView
      shop={shop}
      categories={categories.data ?? []}
      ownerPhone={owner.user?.phone ?? null}
      upload={(kind, f, p) => uploadShopMedia(client, kind, f, p)}
      onSaveBasics={put('basics')}
      onSaveLocation={put('location')}
      onSavePhotos={put('photos')}
      onSaveContact={put('contact')}
      onSaveSocial={put('social')}
    />
  );
}
