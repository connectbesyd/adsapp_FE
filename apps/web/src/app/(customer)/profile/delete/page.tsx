'use client';

import { Spinner } from '@adsapp/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { RequireUser } from '@/components/require-user';
import { DeleteAccountView } from '@/features/profile/delete-account-view';
import { userApi } from '@/lib/api';
import { cartStore } from '@/lib/cart';
import { useProfile } from '@/queries/account';

/** Delete account (U-20). The server logs out every session. */
export default function DeleteAccountPage() {
  return (
    <RequireUser what="your account" title="Delete account">
      <DeleteAccount />
    </RequireUser>
  );
}

function DeleteAccount() {
  const profile = useProfile();
  const qc = useQueryClient();
  const router = useRouter();
  if (!profile.data) return <div className="flex justify-center py-24"><Spinner /></div>;
  return (
    <DeleteAccountView
      profile={profile.data}
      onSendCode={async (channel, confirm) => void (await userApi.post('/me/delete/otp', { channel, confirm }))}
      onDelete={async (channel, code, confirm) => {
        await userApi.post('/me/delete', { channel, code, confirm });
        userApi.session.clear();
        qc.clear();
        // The cart is kept on the device: don't hand it to the next person on this phone.
        cartStore.clear();
        toast.success('Your account was deleted');
        router.push('/');
      }}
    />
  );
}
