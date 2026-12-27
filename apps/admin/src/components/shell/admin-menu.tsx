'use client';

import { cn, MENU_BUTTON, MenuIcon } from '@adsapp/ui';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { AdminBrand } from './brand';
import { type AdminPerson, Appearance, LogoutButton, PersonCard } from './account-menu';
import { type AdminCounts, NavList } from './nav';

/** How long closing takes: the slide out (220 ms) and the arrow folding back into three lines. */
const CLOSE_MS = 260;

/**
 * The menu on phones and tablets: the laptop's left column as a drawer, the same as the user app's
 * (mobile-menu.tsx there). Native <dialog>, so the focus trap, Esc and the blocked page behind
 * come from the browser. Its button sits where the top bar's one is and turns into a ← arrow.
 */
export function AdminMenu({ open, onClose, person, counts, onLogout }: { open: boolean; onClose: () => void; person: AdminPerson; counts: AdminCounts; onLogout: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pathname = usePathname();
  /** The drawer is on screen: open, or still sliding out after closing. */
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  const closing = shown && !open;
  /** The icon is an arrow. Set a frame after opening, so the three lines show first. */
  const [arrow, setArrow] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setArrow(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }
    if (!dialog.open) return;
    const t = window.setTimeout(() => {
      dialog.close();
      setArrow(false);
      setShown(false);
    }, CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [open]);

  // Close on navigation (back button, a link inside a page behind, …).
  useEffect(() => onClose(), [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Laptops have the menu on the page: close if the screen grows past the phone layout.
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia('(min-width: 64rem)');
    const onChange = () => wide.matches && onClose();
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, [open, onClose]);

  return (
    <dialog
      ref={ref}
      id="admin-menu"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        'bg-surface text-ink m-0 h-dvh max-h-dvh w-[var(--drawer-w)] max-w-none overflow-visible p-0 shadow-2xl [--drawer-w:min(20rem,86vw)]',
        'backdrop:bg-black/45',
        closing ? 'animate-drawer-out backdrop:animate-fade-out' : 'animate-drawer-in backdrop:animate-fade-in',
      )}
    >
      {shown && (
        <div className="flex h-full flex-col pt-[env(safe-area-inset-top)]">
          <header className="flex h-16 shrink-0 items-center gap-3 px-4">
            <h2 id={titleId} className="sr-only">
              Menu
            </h2>
            <button
              type="button"
              aria-label="Close menu"
              onClick={onClose}
              className={cn(MENU_BUTTON, 'active:bg-canvas-hover -ml-1 transition-colors', closing ? 'animate-drawer-pin-out' : 'animate-drawer-pin-in')}
            >
              <MenuIcon arrow={arrow && open} />
            </button>
            <AdminBrand />
          </header>
          {/* overscroll-contain: reaching the end of the menu doesn't scroll the page behind it. */}
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <PersonCard {...person} className="rounded-control bg-subtle p-3" />
            <NavList role={person.role} counts={counts} onNavigate={onClose} />
            <div className="border-line mt-auto flex flex-col gap-3 border-t pt-4">
              <Appearance className="px-1" />
              <LogoutButton onLogout={onLogout} />
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
