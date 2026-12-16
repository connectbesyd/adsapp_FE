import { Bike, CalendarClock, Clapperboard, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

export interface QuickLink {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  /** Icon tile colours. */
  tone: string;
}

/** Also shown in the laptop side column (components/shell/side-nav.tsx). */
export const QUICK_LINKS: QuickLink[] = [
  {
    href: '/shops?appointments=true',
    label: 'Book a token',
    hint: 'Shops taking bookings',
    icon: CalendarClock,
    tone: 'bg-primary-soft text-primary',
  },
  {
    href: '/shops?delivery=true',
    label: 'Home delivery',
    hint: 'Order from shops nearby',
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
 * Home shortcuts: shops that take bookings or deliver nearby (U-35, U-11), and the creator programme (CR-01).
 * Tablets only: phones have them in the bottom bar's + menu, laptops in the side column.
 */
export function QuickLinks() {
  return (
    <nav aria-label="Shortcuts" className="hidden grid-cols-3 gap-3 md:grid lg:hidden">
      {QUICK_LINKS.map(({ href, label, hint, icon: Icon, tone }) => (
        <Link
          key={href}
          href={href}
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
