'use client';

import { Avatar, cn, useTheme } from '@adsapp/ui';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Crown, LogOut, Moon } from 'lucide-react';
import { Bookmark, Compass, LifeBuoy, Package, Settings, Store, TicketPercent, UserRound } from '@/components/solid-icons';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { guideStore } from '@/features/guide/guide-store';
import { userApi } from '@/lib/api';
import { cartStore } from '@/lib/cart';
import { phone as formatPhone } from '@/lib/format';
import { useUserSession } from '@/lib/session';

/**
 * The header's account button (18 Dec 2026): a drop-down card with who is
 * logged in, the business shortcut as a highlighted card, grouped links, a
 * dark mode switch and log out.
 */
export function AccountMenu() {
  const session = useUserSession();
  const user = session.user;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();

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

  if (!user) return null;
  const name = user.name ?? 'Your account';
  const contact = user.email ?? (user.phone ? formatPhone(user.phone) : 'Profile and settings');
  const owner = user.role === 'owner';

  function logout() {
    setOpen(false);
    void userApi.session.logout().finally(() => {
      qc.clear();
      // The cart is kept on the device: don't hand it to the next person on it.
      cartStore.clear();
      router.push('/');
    });
  }

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        data-guide="account"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex min-h-11 items-center gap-2.5 rounded-full pr-2 transition-colors',
          open ? 'bg-primary-soft' : 'hover:bg-canvas',
        )}
      >
        <Avatar name={user.name ?? 'You'} size="sm" />
        <span className="hidden max-w-36 truncate font-semibold xl:inline">{name}</span>
        <ChevronDown
          className={cn(
            'text-muted hidden size-4 transition-transform xl:block',
            open && 'rotate-180',
          )}
          aria-hidden
        />
        <span className="sr-only xl:hidden">Your account</span>
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Your account"
          className="border-line bg-surface text-ink animate-fade-in absolute top-[calc(100%+10px)] right-0 z-50 flex w-[300px] flex-col gap-2 rounded-[22px] border p-2 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.28),0_2px_8px_rgba(15,23,42,0.06)]"
        >
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            className="hover:bg-subtle flex items-center gap-3 rounded-[16px] p-2"
          >
            <Avatar name={user.name ?? 'You'} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-semibold">{name}</span>
              <span className="text-muted truncate text-xs">{contact}</span>
            </span>
          </Link>

          {/* The business shortcut, highlighted like an upgrade card. */}
          <Link
            href={owner ? '/shop' : '/business'}
            onClick={() => setOpen(false)}
            className="from-primary flex items-center gap-2.5 rounded-[14px] bg-gradient-to-r to-[#7c9bff] px-3 py-3 font-semibold text-white transition-[filter] hover:brightness-110"
          >
            {owner ? (
              <Store className="size-5" aria-hidden />
            ) : (
              <Crown className="size-5 fill-[#ffd54a] text-[#ffd54a]" aria-hidden />
            )}
            <span className="flex-1 text-sm">
              {owner ? 'My shop dashboard' : 'List your business'}
            </span>
            <span className="text-primary rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold tracking-wide">
              {owner ? 'OWNER' : 'FREE'}
            </span>
          </Link>

          <Group>
            <Item href="/profile" icon={<UserRound />} onPick={() => setOpen(false)}>
              My profile
            </Item>
            <Item href="/orders" icon={<Package />} onPick={() => setOpen(false)}>
              My orders
            </Item>
            <Item href="/wallet" icon={<TicketPercent />} onPick={() => setOpen(false)}>
              Coupon wallet
            </Item>
            <Item href="/profile" icon={<Settings />} onPick={() => setOpen(false)}>
              Settings
            </Item>
          </Group>

          <Group>
            <Item href="/profile/saved" icon={<Bookmark />} onPick={() => setOpen(false)}>
              Saved offers and shops
            </Item>
            <Item href="/help" icon={<LifeBuoy />} onPick={() => setOpen(false)}>
              Help center
            </Item>
            <Item
              href="/"
              icon={<Compass />}
              onPick={() => {
                setOpen(false);
                guideStore.start();
              }}
            >
              Show me around
            </Item>
          </Group>

          <DarkModeRow />

          <button
            type="button"
            onClick={logout}
            className="bg-danger-soft text-danger flex min-h-11 items-center gap-3 rounded-[14px] px-3 text-sm font-semibold transition-[filter] hover:brightness-95"
          >
            <LogOut className="size-[18px]" aria-hidden />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

function Group({ children }: { children: ReactNode }) {
  return <div className="bg-subtle flex flex-col rounded-[14px] p-1">{children}</div>;
}

function Item({
  href,
  icon,
  onPick,
  children,
}: {
  href: string;
  icon: ReactNode;
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onPick}
      className="group hover:bg-surface flex min-h-10 items-center gap-3 rounded-[10px] px-2.5 text-sm font-medium transition-[background-color,box-shadow] hover:shadow-sm"
    >
      <span className="text-muted group-hover:text-ink [&>svg]:size-[18px]" aria-hidden>
        {icon}
      </span>
      <span className="flex-1">{children}</span>
      <ChevronRight
        className="text-muted size-4 opacity-0 transition-opacity group-hover:opacity-100"
        aria-hidden
      />
    </Link>
  );
}

/** Light or dark, from whatever shows now (System follows the device until switched here). */
function DarkModeRow() {
  const { setTheme } = useTheme();
  const [, rerender] = useState(0);
  const dark = document.documentElement.dataset.theme === 'dark';
  return (
    <div className="flex min-h-11 items-center gap-3 px-3.5 text-sm font-medium">
      <Moon className="text-muted size-[18px]" aria-hidden />
      <span className="flex-1">Dark mode</span>
      <button
        type="button"
        role="switch"
        aria-checked={dark}
        aria-label="Dark mode"
        onClick={() => {
          setTheme(dark ? 'light' : 'dark');
          rerender((n) => n + 1);
        }}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
          dark ? 'bg-primary' : 'bg-line-strong',
        )}
      >
        <span
          className={cn(
            'inline-block size-5 rounded-full bg-white shadow transition-transform',
            dark ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  );
}
