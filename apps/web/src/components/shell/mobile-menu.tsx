'use client';

import { cn, IconButton } from '@adsapp/ui';
import { ChevronRight, LogIn, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { phone as formatPhone } from '@/lib/format';
import { useUserSession } from '@/lib/session';
import { ActionRow, useActionLinks } from './action-links';
import { Brand } from './brand';
import { SIDE_NAV } from './nav-items';
import { type ShellCounts, SideNavLink } from './side-nav';

const FOOTER_LINKS = [
  { href: '/help', label: 'Help' },
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
];

/**
 * Phone sidebar: the laptop's left column as a drawer from the left, opened
 * by the menu button in the phone top bar. Native <dialog>, so the focus
 * trap, Esc and the blocked page behind come from the browser.
 */
export function MobileMenu({
  open,
  onClose,
  counts,
}: {
  open: boolean;
  onClose: () => void;
  counts: ShellCounts;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pathname = usePathname();
  const session = useUserSession();
  const { openLogin } = useLoginGate();
  const [business] = useActionLinks();
  const user = session.user;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Close on navigation (back button, a link inside a page behind, …).
  useEffect(() => onClose(), [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tablets and laptops have the sidebar on the page: close if the screen grows past the phone layout.
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia('(min-width: 48rem)');
    const onChange = () => wide.matches && onClose();
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, [open, onClose]);

  return (
    <dialog
      ref={ref}
      id="mobile-menu"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        'bg-surface text-ink m-0 h-dvh max-h-dvh w-[min(20rem,86vw)] max-w-none overflow-hidden p-0 shadow-2xl',
        'animate-drawer-in backdrop:animate-fade-in backdrop:bg-black/45',
      )}
    >
      {open && (
        <div className="flex h-full flex-col pt-[env(safe-area-inset-top)]">
          <header className="flex h-16 shrink-0 items-center justify-between gap-3 pr-2 pl-4">
            <h2 id={titleId} className="sr-only">
              Menu
            </h2>
            <Brand className="[&>span:last-child]:text-[22px]" />
            <IconButton label="Close menu" tone="plain" onClick={onClose}>
              <X className="size-5" />
            </IconButton>
          </header>

          {/* overscroll-contain: reaching the end of the menu doesn't scroll the page behind it. */}
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {user ? (
              <Link
                href="/profile"
                onClick={onClose}
                className="rounded-control bg-subtle flex min-h-14 items-center gap-3 px-3"
              >
                <span className="bg-primary-soft text-primary-ink flex size-10 shrink-0 items-center justify-center rounded-full">
                  <UserRound className="size-5" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{user.name ?? 'My account'}</span>
                  <span className="text-muted truncate text-sm">
                    {user.phone ? formatPhone(user.phone) : (user.email ?? 'Profile and settings')}
                  </span>
                </span>
                <ChevronRight className="text-muted size-5 shrink-0" aria-hidden />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openLogin();
                }}
                className="rounded-control bg-subtle flex min-h-14 items-center gap-3 px-3 text-left"
              >
                <span className="bg-primary-soft text-primary-ink flex size-10 shrink-0 items-center justify-center rounded-full">
                  <LogIn className="size-5" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">Log in or sign up</span>
                  <span className="text-muted text-sm">Coupons, orders, bookings</span>
                </span>
                <ChevronRight className="text-muted size-5 shrink-0" aria-hidden />
              </button>
            )}

            {business && <ActionRow link={business} featured onClick={onClose} />}

            <nav aria-label="Menu" className="flex flex-col gap-0.5">
              {SIDE_NAV.map((item) => (
                <SideNavLink key={item.href} item={item} counts={counts} onNavigate={onClose} />
              ))}
            </nav>

            <nav
              aria-label="About Adsapp"
              className="border-line text-muted mt-auto flex gap-4 border-t px-3.5 pt-3 text-sm"
            >
              {FOOTER_LINKS.map((l) => (
                <Link key={l.href} href={l.href} onClick={onClose} className="hover:text-ink py-1">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </dialog>
  );
}
