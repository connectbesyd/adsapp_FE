import { type Category } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { type ReactNode } from 'react';
import { LiveSearch } from '@/components/shell/live-search';
import { PAGE_SEARCH_ID } from '@/components/shell/mobile-bars';
import { BannerSkeleton } from './banner-carousel';
import { CategoryStrip, CategoryStripSkeleton } from './category-strip';

/** A white block: edge to edge on phones (the calc cancels the page's side padding), a card from `md`. */
function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'bg-surface md:rounded-card relative max-md:mx-[calc(50%-50vw)] md:overflow-hidden',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Joined to the white top bar on phones (`-mt-3` cancels the page's top padding); above the
 *  categories, so the search suggestions open over them. */
const TOP = 'z-20 max-sm:-mt-3';

/**
 * Home's header (white like the top bar, 23 Dec 2026): search (phones; laptops have it in the top
 * bar) and the area banners in one block, then the category tabs in a block of their own with the
 * filters under them (owner, 25 Dec 2026). Without banners the categories join the search.
 */
export function HomeHeader({
  banner,
  categories,
  loading,
  selected,
  onSelect,
}: {
  /** The banners or their skeleton; null when there are none. */
  banner: ReactNode;
  categories: Category[];
  loading?: boolean;
  selected: string | null;
  onSelect: (slug: string | null) => void;
}) {
  return (
    <>
      <Panel className={cn(TOP, !banner && 'md:hidden')}>
        <div id={PAGE_SEARCH_ID} className="px-4 pt-1.5 pb-1 md:hidden">
          <LiveSearch hints />
        </div>
        {banner}
      </Panel>
      {(categories.length > 0 || loading) && (
        // The filter card sits right under it: no rounded corners at the bottom.
        <Panel className={cn('pt-1 md:rounded-b-none', !banner && 'max-sm:-mt-3 sm:max-md:-mt-4')}>
          {categories.length > 0 ? (
            <CategoryStrip categories={categories} selected={selected} onSelect={onSelect} />
          ) : (
            <CategoryStripSkeleton />
          )}
        </Panel>
      )}
    </>
  );
}

/** The header's shape before the page is ready. */
export function HomeHeaderSkeleton() {
  return (
    <>
      <Panel className={TOP}>
        <div className="px-4 pt-1.5 pb-1 md:hidden">
          <div className="bg-skeleton h-10 animate-pulse rounded-[12px]" />
        </div>
        <BannerSkeleton />
      </Panel>
      <Panel className="pt-1">
        <CategoryStripSkeleton />
      </Panel>
    </>
  );
}
