import { Bike, CalendarClock, Clapperboard, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

const LINKS: { href: string; label: string; hint: string; icon: LucideIcon; tone: string }[] = [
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

/** Home shortcuts: shops that take bookings or deliver nearby (U-35, U-11), and the creator programme (CR-01). */
export function QuickLinks() {
  return (
    <nav aria-label="Shortcuts" className="grid grid-cols-3 gap-2 sm:gap-3">
      {LINKS.map(({ href, label, hint, icon: Icon, tone }) => (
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
            <span className="text-sm leading-tight font-semibold sm:text-[15px]">{label}</span>
            <span className="text-muted hidden text-xs sm:block">{hint}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
