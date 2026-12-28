import { notFound } from 'next/navigation';
import { SETTING_GROUPS } from '@/features/setup/setting-groups';
import { SettingsGroup } from '@/features/setup/settings-group';

export function generateStaticParams() {
  return SETTING_GROUPS.map((g) => ({ group: g.slug }));
}

/** One group of platform settings (A-09). */
export default async function SettingsGroupPage({ params }: { params: Promise<{ group: string }> }) {
  const { group } = await params;
  if (!SETTING_GROUPS.some((g) => g.slug === group)) notFound();
  return <SettingsGroup key={group} slug={group} />;
}
