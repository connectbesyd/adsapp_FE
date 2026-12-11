import {
  Bell,
  CalendarClock,
  CalendarDays,
  Clapperboard,
  Compass,
  Heart,
  House,
  type LucideIcon,
  Package,
  Settings,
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
 * Left column on laptops (prototype). Left out on purpose (PRD §3):
 * scratch cards (not in the PRD). Phones reach events, videos and
 * appointments from Home's chips and the Profile page.
 */
export const SIDE_NAV: NavItem[] = [
  { href: '/', label: 'Home', icon: House },
  { href: '/shops', label: 'Explore shops', icon: Compass },
  { href: '/?type=coupons', label: 'Deals near you', icon: TicketPercent, badge: 'deals' },
  { href: '/events', label: 'Events', icon: CalendarDays },
  { href: '/videos', label: 'Videos', icon: Clapperboard },
  { href: '/orders', label: 'Online orders', icon: Package, auth: true },
  { href: '/wallet', label: 'Coupon wallet', icon: TicketPercent, auth: true },
  { href: '/appointments', label: 'Appointments', icon: CalendarClock, auth: true },
  { href: '/profile/following', label: 'Following', icon: Heart, auth: true },
  { href: '/notifications', label: 'Notifications', icon: Bell, auth: true, badge: 'unread' },
  { href: '/profile', label: 'Settings', icon: Settings, auth: true },
];

/** Bottom bar on phones. */
export const BOTTOM_NAV: NavItem[] = [
  { href: '/', label: 'Home', icon: House },
  { href: '/shops', label: 'Shops', icon: Compass },
  { href: '/wallet', label: 'Wallet', icon: TicketPercent, auth: true },
  { href: '/orders', label: 'Orders', icon: Package, auth: true },
  { href: '/profile', label: 'Profile', icon: UserRound, auth: true },
];

export function isActive(pathname: string, href: string): boolean {
  const path = href.split('?')[0]!;
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
}
