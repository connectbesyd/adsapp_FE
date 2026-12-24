/**
 * Offers linked to items (22 Dec 2026): "Order item" under a post's photo opens the shop's items
 * at these items, scrolled to and highlighted as if tapped (`?tab=items&item=<id>,<id>`).
 */
const ID = /^[0-9a-f-]{36}$/i;

export function orderItemsHref(shopSlug: string, itemIds: readonly string[]): string {
  return `/s/${shopSlug}?tab=items&item=${itemIds.join(',')}`;
}

/** The ids in `?item=`, ignoring anything that isn't one. */
export function focusedItemIds(param: string | null): string[] {
  return (param ?? '')
    .split(',')
    .filter((id) => ID.test(id))
    .slice(0, 50);
}

/** The photo viewer's button for a post linked to items; none when it has none. */
export function orderItemsLink(
  shopSlug: string,
  items: readonly { id: string }[] | undefined,
): { href: string; label: string } | undefined {
  if (!items?.length) return undefined;
  return {
    href: orderItemsHref(
      shopSlug,
      items.map((i) => i.id),
    ),
    label: items.length === 1 ? 'Order item' : 'Order items',
  };
}
