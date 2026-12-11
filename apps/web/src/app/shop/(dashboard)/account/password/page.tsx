'use client';

import { Card, EmptyState } from '@adsapp/ui';
import Link from 'next/link';
import { toast } from 'sonner';
import { PasswordView } from '@/features/shop-settings/password-view';
import { useShopCtx } from '@/queries/shop';

/**
 * Staff change their own password (S-18): POST /auth/staff/password. Owners
 * log in with a code and have no password (test report T-9).
 */
export default function StaffPasswordPage() {
  const { client, role } = useShopCtx();
  if (role !== 'staff') {
    return (
      <Card>
        <EmptyState
          title="Owners don’t have a password"
          body="You log in with a code sent to your phone or email. Staff logins set their own passwords here."
          action={<Link href="/shop" className="font-semibold text-primary-ink hover:underline">Back to the dashboard</Link>}
        />
      </Card>
    );
  }
  return (
    <PasswordView
      onSubmit={async (v) => {
        await client.post('/auth/staff/password', v);
        toast.success('Password changed');
      }}
    />
  );
}
