'use client';

import { toast } from 'sonner';
import { PasswordView } from '@/features/shop-settings/password-view';
import { useShopCtx } from '@/queries/shop';

/** Staff change their own password (S-18): POST /auth/staff/password. */
export default function StaffPasswordPage() {
  const { client } = useShopCtx();
  return (
    <PasswordView
      onSubmit={async (v) => {
        await client.post('/auth/staff/password', v);
        toast.success('Password changed');
      }}
    />
  );
}
