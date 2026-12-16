'use client';

import { type AdminRole } from '@adsapp/shared';
import { Badge, cn, CountBadge, ThemeSetting } from '@adsapp/ui';
import {
  Activity,
  BadgeCheck,
  Clapperboard,
  ChartColumn,
  CreditCard,
  Flag,
  GalleryHorizontal,
  Gauge,
  LifeBuoy,
  type LucideIcon,
  Tags,
  Menu,
  Receipt,
  Search,
  Settings2,
  Sparkles,
  Store,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';

export const ROLE_LABEL: Record<AdminRole, string> = { super_admin: 'Super admin', admin: 'Admin', manager: 'Manager', support: 'Support' };

interface Item {
  href: string;
  label: string;
  icon: LucideIcon;
  roles?: AdminRole[];
  badge?: keyof AdminCounts;
}
export interface AdminCounts {
  reports: number;
  approvals: number;
  tickets: number;
}

/** Areas follow PRD §8; who sees what follows the privilege matrix (§3). The API enforces it. */
const GROUPS: { label: string; items: Item[] }[] = [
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
      { href: '/creators', label: 'Creators', icon: Clapperboard, roles: ['super_admin', 'admin', 'manager'] },
      { href: '/lookup', label: 'Look-up', icon: Search },
      { href: '/tickets', label: 'Tickets', icon: LifeBuoy, badge: 'tickets' },
    ],
  },
  {
    label: 'Money',
    items: [
      { href: '/subscriptions', label: 'Subscriptions', icon: CreditCard },
      { href: '/payments', label: 'Payments', icon: Receipt },
      { href: '/revenue', label: 'Revenue', icon: ChartColumn },
      { href: '/approvals', label: 'Approvals', icon: BadgeCheck, badge: 'approvals' },
    ],
  },
  {
    label: 'Setup',
    items: [
      { href: '/plans', label: 'Packages & settings', icon: Settings2 },
      { href: '/categories', label: 'Categories', icon: Tags },
      { href: '/accounts', label: 'Admin accounts', icon: UserCog, roles: ['super_admin', 'admin', 'manager'] },
      { href: '/activity', label: 'Activity log', icon: Activity },
    ],
  },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  if (href === '/shops') return pathname === '/shops' || (pathname.startsWith('/shops/') && !pathname.startsWith('/shops/new'));
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  role,
  name,
  email,
  counts,
  onLogout,
  children,
}: {
  role: AdminRole;
  name: string | null;
  email: string | null;
  counts: AdminCounts;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  // The narrow-screen menu is a modal: focus moves in, Esc closes it, focus goes back to the Menu button.
  useEffect(() => {
    if (!open) return;
    const opener = menuButton.current;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus();
    };
  }, [open]);

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-5">
      {GROUPS.map((g) => {
        const items = g.items.filter((i) => !i.roles || i.roles.includes(role));
        return (
          <div key={g.label} className="flex flex-col gap-0.5">
            <p className="px-3 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">{g.label}</p>
            {items.map((i) => {
              const on = isActive(pathname, i.href);
              return (
                <Link key={i.href} href={i.href} onClick={() => setOpen(false)} aria-current={on ? 'page' : undefined} className={cn('flex min-h-10 items-center gap-3 rounded-[10px] px-3 text-[15px] font-medium', on ? 'bg-primary-soft text-ink' : 'hover:bg-subtle')}>
                  <i.icon className={cn('size-[18px]', on && 'text-primary')} aria-hidden strokeWidth={1.75} />
                  <span className="flex-1">{i.label}</span>
                  {i.badge && <CountBadge count={counts[i.badge]} tone={i.badge === 'reports' ? 'accent' : 'primary'} />}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  const account = (
    <div className="flex flex-col gap-2 border-t border-line pt-4">
      <div className="px-3">
        <p className="truncate font-semibold">{name ?? email}</p>
        <p className="truncate text-sm text-muted">{email}</p>
        <Badge tone="primary" className="mt-1">
          {ROLE_LABEL[role]}
        </Badge>
      </div>
      <div className="flex flex-col gap-1.5 px-3 pt-1">
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">Appearance</p>
        <ThemeSetting compact />
      </div>
      <button type="button" onClick={onLogout} className="rounded-[10px] px-3 py-2 text-left text-sm font-semibold text-danger hover:bg-danger-soft">
        Log out
      </button>
    </div>
  );

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <button ref={menuButton} type="button" aria-label="Menu" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(true)} className="flex size-11 items-center justify-center rounded-full hover:bg-subtle">
          <Menu className="size-5" />
        </button>
        <AdminBrand />
      </header>
      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="hidden border-r border-line bg-surface lg:block">
          <div className="sticky top-0 flex h-dvh flex-col gap-6 overflow-y-auto px-3 py-5">
            <div className="px-3">
              <AdminBrand />
            </div>
            {nav}
            <div className="mt-auto">{account}</div>
          </div>
        </aside>
        <main id="main" className="min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto max-w-[1280px]">{children}</div>
        </main>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" tabIndex={-1} aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div role="dialog" aria-modal="true" aria-label="Admin menu" className="absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col gap-5 overflow-y-auto bg-surface p-4">
            <div className="flex items-center justify-between">
              <AdminBrand />
              <button ref={closeButton} type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="flex size-11 items-center justify-center rounded-full hover:bg-subtle">
                <X className="size-5" />
              </button>
            </div>
            {nav}
            {account}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminBrand() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Adsapp admin home">
      <span className="flex size-8 items-center justify-center rounded-[8px] bg-primary">
        <span className="size-3 rounded-[2px] bg-white/90" />
      </span>
      <span className="text-xl font-semibold tracking-tight">
        Ads<span className="font-normal">app</span>
      </span>
      <Badge tone="neutral">Admin</Badge>
    </Link>
  );
}
