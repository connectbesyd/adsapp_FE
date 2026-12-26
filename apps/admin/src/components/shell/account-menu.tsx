'use client';

import { type AdminRole } from '@adsapp/shared';
import { Avatar, Badge, cn, ThemeSetting } from '@adsapp/ui';
import { ChevronDown, ExternalLink, LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { Activity, Compass, IdCard } from '@/components/icons';
import { ROLE_LABEL } from '@/lib/roles';
import { env } from '@/lib/env';

export interface AdminPerson {
  role: AdminRole;
  name: string | null;
  email: string | null;
}

/** The header's account button: who is logged in, a few links, light or dark, log out. */
export function AccountMenu({ role, name, email, onLogout }: AdminPerson & { onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const pathname = usePathname();
  const who = name ?? email ?? 'Your account';

  // Close on a click outside, on Esc (focus back to the button), and when the page changes.
  const close = useEffectEvent((refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  });
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    close(false);
  }, [pathname]);

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn('flex min-h-11 items-center gap-2.5 rounded-full pr-2 transition-colors', open ? 'bg-primary-soft' : 'hover:bg-canvas')}
      >
        <Avatar name={who} size="sm" />
        <span className="hidden max-w-36 truncate font-semibold xl:inline">{who}</span>
        <ChevronDown className={cn('text-muted hidden size-4 transition-transform xl:block', open && 'rotate-180')} aria-hidden />
        <span className="sr-only xl:hidden">Your account</span>
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Your account"
          className="border-line bg-surface text-ink animate-fade-in absolute top-[calc(100%+10px)] right-0 z-50 flex w-[300px] flex-col gap-2 rounded-[22px] border p-2 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28),0_2px_8px_rgba(15,23,42,0.06)]"
        >
          <PersonCard role={role} name={name} email={email} className="p-2" />
          <div className="bg-subtle flex flex-col rounded-[14px] p-1">
            <Item href="/activity" icon={<Activity />}>
              Activity log
            </Item>
            {role !== 'support' && (
              <Item href="/accounts" icon={<IdCard />}>
                Admin accounts
              </Item>
            )}
            <a href={env.webUrl} target="_blank" rel="noopener noreferrer" className={ITEM}>
              <ItemIcon>
                <Compass />
              </ItemIcon>
              <span className="flex-1">Open the user app</span>
              <ExternalLink className="text-muted size-4" aria-hidden />
            </a>
          </div>
          <Appearance className="px-2 py-1" />
          <LogoutButton onLogout={onLogout} />
        </div>
      )}
    </div>
  );
}

const ITEM =
  'group hover:bg-surface flex min-h-10 items-center gap-3 rounded-[10px] px-2.5 text-sm font-medium transition-[background-color,box-shadow] hover:shadow-sm';

function ItemIcon({ children }: { children: ReactNode }) {
  return (
    <span className="text-muted group-hover:text-ink [&>svg]:size-[18px]" aria-hidden>
      {children}
    </span>
  );
}

function Item({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} className={ITEM}>
      <ItemIcon>{icon}</ItemIcon>
      <span className="flex-1">{children}</span>
    </Link>
  );
}

export function PersonCard({ role, name, email, className }: AdminPerson & { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <Avatar name={name ?? email ?? 'You'} />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        <p className="max-w-full truncate font-semibold">{name ?? email}</p>
        {name && <p className="text-muted max-w-full truncate text-xs">{email}</p>}
        <Badge tone="primary">{ROLE_LABEL[role]}</Badge>
      </div>
    </div>
  );
}

export function Appearance({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <p className="text-muted text-xs font-bold tracking-wide uppercase">Appearance</p>
      <ThemeSetting compact />
    </div>
  );
}

export function LogoutButton({ onLogout }: { onLogout: () => void }) {
  return (
    <button
      type="button"
      onClick={onLogout}
      className="bg-danger-soft text-danger flex min-h-11 items-center gap-3 rounded-[14px] px-3 text-sm font-semibold transition-[filter] hover:brightness-95"
    >
      <LogOut className="size-[18px]" aria-hidden />
      Log out
    </button>
  );
}
