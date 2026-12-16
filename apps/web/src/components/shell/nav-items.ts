import {
  Bell,
  CalendarClock,
  CalendarDays,
  Clapperboard,
  Compass,
  Heart,
  House,
  Images,
  type LucideIcon,
  Package,
  Settings,
  Ticket,
  TicketPercent,
  UserRound,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Needs a login to be useful; guests get the login sheet. */
  auth?: boolean;
  /** Which count from the shell to show, if any. */
  badge?: 'deals' | 'unread';
}

/**
 * Left column on laptops (prototype). Scratch cards and special offers are
 * the home feed's coupon and offer filters. Phones reach events, videos and
 * appointments from Home's chips and the Profile page.
 */
export const SIDE_NAV: NavItem[] = [
  { href: '/', label: 'Home', icon: House },
  { href: '/shops', label: 'Explore shops', icon: Compass },
  { href: '/?type=coupons', label: 'Scratch cards', icon: Ticket, badge: 'deals' },
  { href: '/?type=offers', label: 'Special offers', icon: Images },
  { href: '/events', label: 'Events', icon: CalendarDays },
  { href: '/videos', label: 'Videos', icon: Clapperboard },
  { href: '/orders', label: 'Online orders', icon: Package, auth: true },
  { href: '/wallet', label: 'Coupon wallet', icon: TicketPercent, auth: true },
  { href: '/appointments', label: 'Appointments', icon: CalendarClock, auth: true },
  { href: '/profile/following', label: 'Following', icon: Heart, auth: true },
  { href: '/notifications', label: 'Notifications', icon: Bell, auth: true, badge: 'unread' },
  { href: '/profile', label: 'Settings', icon: Settings, auth: true },
];

/**
 * Bottom bar on phones, two each side of the centre + button (mobile-bars.tsx).
 * Scratch cards and offers are the home feed's filters. Profile is in the top
 * bar; shops, wallet and orders are reached from Profile.
 */
export const BOTTOM_NAV: NavItem[] = [
  { href: '/', label: 'Home', icon: House },
  { href: '/events', label: 'Events', icon: CalendarDays },
  { href: '/?type=coupons', label: 'Scratch', icon: Ticket },
  { href: '/profile', label: 'Profile', icon: UserRound, auth: true },
];

export function isActive(pathname: string, href: string): boolean {
  const path = href.split('?')[0]!;
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
}

/**
 * Like isActive, but home-feed links tell their filters apart: "/" is active
 * only with no `type`, "/?type=coupons" only with that type.
 */
export function isActiveWithType(pathname: string, type: string | null, href: string): boolean {
  if (!isActive(pathname, href)) return false;
  if (href.split('?')[0] !== '/') return true;
  return new URLSearchParams(href.split('?')[1] ?? '').get('type') === type;
}
