import { type ReactNode } from 'react';
import { Brand } from '@/components/shell/brand';

export default function SetupLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-[calc(5rem+env(safe-area-inset-top))] items-center justify-between bg-surface px-4 pt-[env(safe-area-inset-top)] sm:px-8">
        <Brand href="/shop" />
        <span className="text-sm font-semibold text-muted">Shop setup</span>
      </header>
      {/* No tab bar here: the forms' sticky Save bar sits at the very bottom (globals.css). */}
      <main id="main" data-no-tabbar="" className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
