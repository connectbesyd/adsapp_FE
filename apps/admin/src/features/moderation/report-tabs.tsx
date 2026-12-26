'use client';

import { cn } from '@adsapp/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type AppIcon, CalendarHeart, Clapperboard, Store } from '@/components/icons';
import { LinkPending } from '@/components/nav-pending';

const TABS: { href: string; label: string; icon: AppIcon }[] = [
  { href: '/moderation', label: 'Shops', icon: Store },
  { href: '/moderation/events', label: 'Events', icon: CalendarHeart },
  { href: '/moderation/videos', label: 'Videos', icon: Clapperboard },
];

/** Switches between the three report queues (shops A-11, videos A-11a, events A-11b). */
export function ReportTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Report queues" className="rounded-field border-line bg-surface flex gap-1 border p-1 sm:self-start">
      {TABS.map((t) => {
        const on = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? 'page' : undefined}
            className={cn(
              'inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[11px] px-2 text-sm min-[360px]:px-4 font-bold transition-colors',
              on ? 'bg-ink text-surface shadow-sm' : 'text-muted hover:text-ink',
            )}
          >
            <LinkPending />
            <t.icon className="size-[18px]" aria-hidden />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
