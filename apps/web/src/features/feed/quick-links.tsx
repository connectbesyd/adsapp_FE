'use client';

import { Bike, CalendarClock, Clapperboard, type AppIcon } from '@/components/solid-icons';
import Link from 'next/link';
import { useIsCreator } from '@/queries/community';

export interface QuickLink {
  href: string;
  label: string;
  hint: string;
  icon: AppIcon;
  /** Icon tile colours. */
  tone: string;
}

/** Also shown in the laptop side column and the phone + menu (components/shell/action-links.tsx). */
const QUICK_LINKS: QuickLink[] = [
  {
    href: '/shops?appointments=true',
    label: 'Book a token',
    hint: 'Shops taking bookings',
    icon: CalendarClock,
    tone: 'bg-primary-soft text-primary',
  },
  {
    href: '/shops?delivery=true',
    label: 'Order online',
    hint: 'Delivered from shops nearby',
    icon: Bike,
    tone: 'bg-success-soft text-success',
  },
  {
    href: '/creator',
    label: 'Become a creator',
    hint: 'For YouTube creators',
    icon: Clapperboard,
    tone: 'bg-accent-soft text-accent-strong',
  },
];

/**
 * The shortcuts for this account: an approved creator gets "Creator dashboard" in place of
 * "Become a creator" (same /creator page, which shows the dashboard once approved).
 */
export function useQuickLinks(): QuickLink[] {
  const creator = useIsCreator();
  if (!creator) return QUICK_LINKS;
  return QUICK_LINKS.map((q) =>
    q.href === '/creator'
      ? { ...q, label: 'Creator dashboard', hint: 'Your codes, sign-ups and reels' }
      : q,
  );
}

/**
 * Home shortcuts: shops that take bookings or deliver nearby (U-35, U-11), and the creator programme (CR-01).
 * Tablets only: phones have them in the bottom bar's + menu, laptops in the side column.
 */
export function QuickLinks() {
  const links = useQuickLinks();
  return (
    <nav aria-label="Shortcuts" className="hidden grid-cols-3 gap-3 md:grid lg:hidden">
      {links.map(({ href, label, hint, icon: Icon, tone }) => (
        <Link
          key={href}
          href={href}
          data-guide={`action:${href}`}
          className="bg-surface border-line hover:bg-subtle flex flex-col items-center gap-1.5 rounded-[14px] border p-3 text-center sm:flex-row sm:items-center sm:gap-3 sm:p-4 sm:text-left"
        >
          <span
            className={`flex size-10 shrink-0 items-center justify-center rounded-full ${tone}`}
          >
            <Icon className="size-5" aria-hidden />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-sm leading-tight font-semibold sm:text-sm">{label}</span>
            <span className="text-muted hidden text-xs sm:block">{hint}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
