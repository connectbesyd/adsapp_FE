'use client';

import { RequireUser } from '@/components/require-user';
import { HelpScreen } from '@/features/help/help-screens';

/** Support tickets (S-16). */
export default function HelpPage() {
  return (
    <RequireUser what="your support tickets">
      <HelpScreen base="/help" />
    </RequireUser>
  );
}
