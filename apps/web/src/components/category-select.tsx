'use client';

import { type Category } from '@adsapp/shared';
import { CategoryIcon, SearchSelect, type SearchSelectOption } from '@adsapp/ui';
import { LayoutGrid } from 'lucide-react';
import { type ComponentProps } from 'react';

/** Categories as picker rows, each with its 3D picture. `all` adds a first row with value ''. */
export function categoryOptions(
  categories: Category[],
  all?: string,
  /** Filters in the URL use the slug; forms send the id. */
  by: 'id' | 'slug' = 'id',
): SearchSelectOption[] {
  const rows = categories.map((c) => ({
    value: c[by],
    label: c.name,
    icon: <CategoryIcon plain icon={c.icon} slug={c.slug} className="size-6" />,
  }));
  return all
    ? [
        { value: '', label: all, icon: <LayoutGrid className="text-ink size-5" aria-hidden /> },
        ...rows,
      ]
    : rows;
}

/**
 * The one way to pick a category (owner's design, 21 Dec 2026): a field with the chosen
 * category's picture, a list with "Find a category" on top and a tick on the chosen row.
 */
export function CategorySelect(
  props: Omit<ComponentProps<typeof SearchSelect>, 'options' | 'searchPlaceholder'> & {
    categories: Category[];
    /** First row meaning "any category" (filters), value ''. */
    all?: string;
  },
) {
  const { categories, all, ...rest } = props;
  return (
    <SearchSelect
      {...(rest as ComponentProps<typeof SearchSelect>)}
      options={categoryOptions(categories, all)}
      searchPlaceholder="Find a category"
      placeholder={rest.placeholder ?? 'Choose a category'}
    />
  );
}
