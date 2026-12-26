'use client';

import { type AdminRole } from '@adsapp/shared';
import { cn, CountBadge } from '@adsapp/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type MouseEvent } from 'react';
import {
  Activity,
  type AppIcon,
  BadgeCheck,
  BarChart3,
  Clapperboard,
  CreditCard,
  Flag,
  GalleryHorizontal,
  Gauge,
  IdCard,
  LifeBuoy,
  Magnifier,
  Receipt,
  Settings,
  Sparkles,
  Store,
  Tag,
  Users,
} from '@/components/icons';
import { LinkPending } from '@/components/nav-pending';

export interface AdminCounts {
  reports: number;
  approvals: number;
  tickets: number;
}

export interface NavItem {
  href: string;
  label: string;
  /** Shorter name for the phone's bottom bar. */
  short?: string;
  icon: AppIcon;
  roles?: AdminRole[];
  badge?: keyof AdminCounts;
}

const NOT_SUPPORT: AdminRole[] = ['super_admin', 'admin', 'manager'];

/** Areas follow PRD §8; who sees what follows the privilege matrix (§3). The API enforces it. */
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Operations',
    items: [
      { href: '/', label: 'Overview', icon: Gauge },
      { href: '/shops/new', label: 'New shops', icon: Sparkles },
      { href: '/shops', label: 'Shops', icon: Store },
      { href: '/moderation', label: 'Reports', icon: Flag, badge: 'reports' },
      { href: '/banners', label: 'Area banners', icon: GalleryHorizontal },
    ],
  },
  {
    label: 'People',
    items: [
      { href: '/users', label: 'Users', icon: Users },
      { href: '/creators', label: 'Creators', icon: Clapperboard, roles: NOT_SUPPORT },
      { href: '/lookup', label: 'Look-up', icon: Magnifier },
      { href: '/tickets', label: 'Tickets', icon: LifeBuoy, badge: 'tickets' },
    ],
  },
  {
    label: 'Money',
    items: [
      { href: '/subscriptions', label: 'Subscriptions', icon: CreditCard },
      { href: '/payments', label: 'Payments', icon: Receipt },
      { href: '/revenue', label: 'Revenue', icon: BarChart3 },
      { href: '/approvals', label: 'Approvals', icon: BadgeCheck, badge: 'approvals' },
    ],
  },
  {
    label: 'Setup',
    items: [
      { href: '/plans', label: 'Packages & settings', icon: Settings },
      { href: '/categories', label: 'Categories', icon: Tag },
      { href: '/accounts', label: 'Admin accounts', icon: IdCard, roles: NOT_SUPPORT },
      { href: '/activity', label: 'Activity log', icon: Activity },
    ],
  },
];

/** The phone's bottom bar; everything else is under "More". */
const PHONE_TABS = ['/', '/shops', '/moderation', '/tickets'];
export const BOTTOM_TABS: NavItem[] = PHONE_TABS.map((href) => NAV_GROUPS.flatMap((g) => g.items).find((i) => i.href === href)!);

export function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  if (href === '/shops') return pathname === '/shops' || (pathname.startsWith('/shops/') && !pathname.startsWith('/shops/new'));
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Tapping the page you are already on goes back to its top, as in the user app. */
export function scrollTopIfHere(e: MouseEvent, href: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || window.location.pathname !== href) return;
  if (!window.location.search) e.preventDefault();
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/** The panel's menu: the laptop's left card and the phone drawer. */
export function NavList({ role, counts, onNavigate }: { role: AdminRole; counts: AdminCounts; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-4">
      {NAV_GROUPS.map((g) => (
        <div key={g.label} className="flex flex-col gap-0.5">
          <p className="text-muted px-3.5 pb-1 text-xs font-bold tracking-wide uppercase">{g.label}</p>
          {g.items
            .filter((i) => !i.roles || i.roles.includes(role))
            .map((i) => {
              const on = isActive(pathname, i.href);
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  aria-current={on ? 'page' : undefined}
                  onClick={(e) => {
                    onNavigate?.();
                    scrollTopIfHere(e, i.href);
                  }}
                  className={cn(
                    'rounded-control text-ink flex min-h-11 items-center gap-3.5 px-3.5 text-sm font-medium transition-colors',
                    on ? 'bg-primary-soft' : 'hover:bg-subtle',
                  )}
                >
                  <LinkPending />
                  <i.icon className={cn('size-5 shrink-0', on && 'text-primary')} aria-hidden />
                  <span className="flex-1">{i.label}</span>
                  {i.badge && <CountBadge count={counts[i.badge]} tone={i.badge === 'reports' ? 'accent' : 'primary'} />}
                </Link>
              );
            })}
        </div>
      ))}
    </nav>
  );
}
