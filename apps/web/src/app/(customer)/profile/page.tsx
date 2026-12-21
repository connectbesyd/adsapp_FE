'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { ProfileView } from '@/features/profile/profile-view';
import { userApi } from '@/lib/api';
import { cartStore } from '@/lib/cart';
import {
  sendContactCode,
  useLocations,
  useProfile,
  useSaveLocation,
  useSaveProfile,
  verifyContact,
} from '@/queries/account';

/** Profile (U-18). */
export default function ProfilePage() {
  return (
    <RequireUser what="your profile" title="Profile">
      <ProfileScreen />
    </RequireUser>
  );
}

function ProfileScreen() {
  const profile = useProfile();
  const save = useSaveProfile();
  const locations = useLocations();
  const saveLocation = useSaveLocation();
  const qc = useQueryClient();
  const router = useRouter();
  if (profile.isPending)
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  if (profile.isError)
    return (
      <Card>
        <ErrorState onRetry={() => void profile.refetch()} />
      </Card>
    );
  return (
    <ProfileView
      profile={profile.data}
      locations={locations.data?.locations}
      onSaveName={async (name) => {
        await save.mutateAsync({ name });
        toast.success('Saved');
      }}
      onToggleOffers={async (notifyOffers) => void (await save.mutateAsync({ notifyOffers }))}
      onSaveLocation={async (v, id) => {
        await saveLocation.mutateAsync({ v, id });
        toast.success('Address saved');
      }}
      onSendContactCode={sendContactCode}
      onVerifyContact={async (channel, target, code) => {
        const p = await verifyContact(channel, target, code);
        qc.setQueryData(['profile', p.id], p);
        toast.success(channel === 'whatsapp' ? 'Mobile number updated' : 'Email updated');
      }}
      onLogout={() =>
        void userApi.session.logout().finally(() => {
          qc.clear();
          // The cart is kept on the device: don't hand it to the next person on this phone.
          cartStore.clear();
          router.push('/');
        })
      }
    />
  );
}
