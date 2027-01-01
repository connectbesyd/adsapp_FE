import { cn } from './cn';

/**
 * The one look of a filter button, on every page of the web and admin apps (owner, 30 Dec 2026):
 * 40 tall on phones and laptops, small corners, white, light blue when on. Used by `Chip` and by
 * `SearchSelect variant="chip"`. Don't change its size or colours on a page; change them here.
 */
export const filterChip = (on?: boolean) =>
  cn(
    'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] border px-3.5 text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    on
      ? 'border-primary bg-primary-soft text-primary-ink'
      : 'border-line bg-surface text-ink hover:bg-subtle',
  );
