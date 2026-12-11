import { type ReactNode } from 'react';
import { Brand } from '@/components/shell/brand';

export default function SetupLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-20 items-center justify-between bg-surface px-4 sm:px-8">
        <Brand href="/shop" />
        <span className="text-sm font-semibold text-muted">Shop setup</span>
      </header>
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-3 py-4 sm:px-0 sm:py-10">
        {children}
      </main>
    </div>
  );
}
