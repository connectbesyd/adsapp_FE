import { type Category } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { type ReactNode } from 'react';
import { LiveSearch } from '@/components/shell/live-search';
import { PAGE_SEARCH_ID } from '@/components/shell/mobile-bars';
import { CategoryStrip, CategoryStripSkeleton } from './category-strip';

/**
 * Edge to edge on phones, joined to the white top bar above it (`-mt-3` cancels the page's top
 * padding, the calc its side padding at any width); a rounded card from `md`, where the search
 * is in the app header.
 */
function Panel({ children, joined }: { children: ReactNode; joined?: boolean }) {
  return (
    <div
      className={cn(
        'bg-surface relative z-20 flex flex-col gap-1 max-md:mx-[calc(50%-50vw)] max-sm:-mt-3',
        'md:rounded-card md:overflow-hidden',
        joined && 'md:rounded-b-none',
      )}
    >
      {children}
    </div>
  );
}

/** Home's header (white like the top bar, 23 Dec 2026): search on phones, then the category tabs. */
export function HomeHeader({
  categories,
  loading,
  selected,
  onSelect,
  joined,
}: {
  categories: Category[];
  loading?: boolean;
  selected: string | null;
  onSelect: (slug: string | null) => void;
  /** The banner sits right under it: no rounded corners at the bottom. */
  joined?: boolean;
}) {
  return (
    <Panel joined={joined}>
      <div id={PAGE_SEARCH_ID} className="px-4 pt-1.5 pb-1 md:hidden">
        <LiveSearch hints />
      </div>
      {categories.length > 0 ? (
        <CategoryStrip categories={categories} selected={selected} onSelect={onSelect} />
      ) : loading ? (
        <CategoryStripSkeleton />
      ) : null}
    </Panel>
  );
}

/** The header's shape before the page is ready. */
export function HomeHeaderSkeleton() {
  return (
    <Panel>
      <div className="px-4 pt-1.5 pb-1 md:hidden">
        <div className="bg-skeleton h-10 animate-pulse rounded-[12px]" />
      </div>
      <CategoryStripSkeleton />
    </Panel>
  );
}
