'use client';

import { RequireUser } from '@/components/require-user';
import { HelpScreen } from '@/features/help/help-screens';

/** Support tickets (S-16). */
export default function HelpPage() {
  return (
    <RequireUser what="your support tickets" title="Help and support">
      <HelpScreen base="/help" />
    </RequireUser>
  );
}
