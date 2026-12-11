'use client';

import { cn } from '@adsapp/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/moderation', label: 'Shops' },
  { href: '/moderation/events', label: 'Events' },
  { href: '/moderation/videos', label: 'Videos' },
];

/** Switches between the three report queues (shops A-11, videos A-11a, events A-11b). */
export function ReportTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Report queues" className="flex gap-1 rounded-control bg-canvas p-1 self-start">
      {TABS.map((t) => {
        const on = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? 'page' : undefined}
            className={cn('inline-flex min-h-10 items-center rounded-[8px] px-4 text-sm font-semibold', on ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
