'use client';

import { type AdminRole } from '@adsapp/shared';
import { cn, CountBadge } from '@adsapp/ui';
import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type MouseEvent, useEffect, useId, useRef, useState } from 'react';
import {
  Activity,
  type AppIcon,
  BadgeCheck,
  BarChart3,
  Clapperboard,
  Coins,
  CreditCard,
  Flag,
  GalleryHorizontal,
  Gauge,
  IdCard,
  LifeBuoy,
  Magnifier,
  Package,
  Receipt,
  Settings,
  Sparkles,
  Store,
  Tag,
  Users,
} from '@/components/icons';
import { LinkPending } from '@/components/nav-pending';
import { SETTING_GROUPS } from '@/features/setup/setting-groups';

export interface AdminCounts {
  reports: number;
  approvals: number;
  tickets: number;
}

interface NavItem {
  href: string;
  label: string;
  icon: AppIcon;
  roles?: AdminRole[];
  badge?: keyof AdminCounts;
  /** Pages listed under this one. It then opens and closes its list instead of being a link. */
  sub?: { href: string; label: string }[];
}

const NOT_SUPPORT: AdminRole[] = ['super_admin', 'admin', 'manager'];

/** Areas follow PRD §8; who sees what follows the privilege matrix (§3). The API enforces it. */
const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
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
      { href: '/revenue', label: 'Revenue', icon: BarChart3, roles: NOT_SUPPORT },
      { href: '/payouts', label: 'Creator payouts', icon: Coins, roles: NOT_SUPPORT },
      { href: '/approvals', label: 'Approvals', icon: BadgeCheck, badge: 'approvals' },
    ],
  },
  {
    label: 'Setup',
    items: [
      { href: '/plans', label: 'Packages', icon: Package },
      { href: '/categories', label: 'Categories', icon: Tag },
      { href: '/accounts', label: 'Admin accounts', icon: IdCard, roles: NOT_SUPPORT },
      { href: '/activity', label: 'Activity log', icon: Activity },
      { href: '/settings', label: 'Settings', icon: Settings, sub: SETTING_GROUPS.map((g) => ({ href: `/settings/${g.slug}`, label: g.title })) },
    ],
  },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  if (href === '/shops') return pathname === '/shops' || (pathname.startsWith('/shops/') && !pathname.startsWith('/shops/new'));
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Tapping the page you are already on goes back to its top, as in the user app. */
function scrollTopIfHere(e: MouseEvent, href: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || window.location.pathname !== href) return;
  if (!window.location.search) e.preventDefault();
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

const ROW = 'rounded-control text-ink flex items-center text-sm font-medium transition-colors';
const rowTone = (on: boolean) => (on ? 'bg-primary-soft' : 'hover:bg-subtle');

/** The panel's menu: the laptop's left column and the phone drawer. */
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
              if (i.sub) return <SubMenu key={i.href} item={i} sub={i.sub} pathname={pathname} onNavigate={onNavigate} />;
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
                  className={cn(ROW, 'min-h-11 gap-3.5 px-3.5', rowTone(on))}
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

/** A menu row that opens a list of pages under it. Already open while you are on one of them. */
function SubMenu({ item, sub, pathname, onNavigate }: { item: NavItem; sub: { href: string; label: string }[]; pathname: string; onNavigate?: () => void }) {
  const on = isActive(pathname, item.href);
  const [open, setOpen] = useState(on);
  const [wasOn, setWasOn] = useState(on);
  if (on !== wasOn) {
    setWasOn(on);
    if (on) setOpen(true);
  }
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  // The row sits low in the menu: bring what just opened into sight.
  useEffect(() => {
    if (open) list.current?.scrollIntoView?.({ block: 'nearest' });
  }, [open]);

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
        className={cn(ROW, 'min-h-11 w-full gap-3.5 px-3.5 text-left', rowTone(on && !open))}
      >
        <item.icon className={cn('size-5 shrink-0', on && 'text-primary')} aria-hidden />
        <span className="flex-1">{item.label}</span>
        <ChevronDown className={cn('text-muted size-4 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        // The line runs down from the middle of the icon above.
        <ul ref={list} id={id} aria-label={item.label} className="border-line mt-0.5 ml-[23px] flex scroll-mb-5 flex-col gap-0.5 border-l pl-3">
          {sub.map((s) => {
            const here = isActive(pathname, s.href);
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={here ? 'page' : undefined}
                  onClick={(e) => {
                    onNavigate?.();
                    scrollTopIfHere(e, s.href);
                  }}
                  className={cn(ROW, 'min-h-11 px-3 lg:min-h-10', rowTone(here))}
                >
                  <LinkPending />
                  {s.label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
