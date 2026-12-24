'use client';

import { type Category } from '@adsapp/shared';
import { CategoryIcon, SearchSelect, type SearchSelectOption } from '@adsapp/ui';
import { type ComponentProps } from 'react';

/** Categories as picker rows, each with its icon. `all` adds a first row with value ''. */
export function categoryOptions(
  categories: Category[],
  all?: string,
  /** Filters in the URL use the slug; forms send the id. */
  by: 'id' | 'slug' = 'id',
): SearchSelectOption[] {
  const rows = categories.map((c) => ({
    value: c[by],
    label: c.name,
    icon: <CategoryIcon plain icon={c.icon} className="size-6" />,
  }));
  return all
    ? [
        { value: '', label: all, icon: <CategoryIcon plain icon="all" className="size-6" /> },
        ...rows,
      ]
    : rows;
}

/**
 * The one way to pick a category (owner's design, 21 Dec 2026): a field with the chosen
 * category's icon, a list with "Find a category" on top and a tick on the chosen row.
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
