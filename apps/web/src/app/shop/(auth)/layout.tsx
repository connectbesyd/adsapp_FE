import { type ReactNode } from 'react';
import { Brand } from '@/components/shell/brand';

/** Sign-up, login and the wizard: no dashboard chrome. */
export default function ShopAuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-[calc(5rem+env(safe-area-inset-top))] items-center justify-between bg-surface px-4 pt-[env(safe-area-inset-top)] sm:px-8">
        <Brand />
        <span className="text-sm font-semibold text-muted">For shops</span>
      </header>
      <main id="main" className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-3 py-6 sm:px-0 sm:py-12">
        {children}
      </main>
    </div>
  );
}
