import { redirect } from 'next/navigation';
import { SETTING_GROUPS } from '@/features/setup/setting-groups';

/** Settings has no page of its own: the menu opens its groups. */
export default function SettingsPage() {
  redirect(`/settings/${SETTING_GROUPS[0]!.slug}`);
}
