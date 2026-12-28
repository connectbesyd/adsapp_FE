import { type ReactNode } from 'react';

/**
 * The laptop right column: stays in place while the page scrolls. The layout makes room for it
 * wherever it is rendered (`data-rail`, app-shell.tsx).
 */
export function RailColumn({ children }: { children: ReactNode }) {
  return (
    <aside data-rail="" className="hidden xl:block">
      <div className="sticky top-[106px] flex max-h-[calc(100dvh-106px)] scrollbar-none flex-col gap-4 overflow-y-auto pb-6">
        {children}
      </div>
    </aside>
  );
}
