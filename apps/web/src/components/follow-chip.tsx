'use client';

import { type FeedItem } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { type InfiniteData, useQueryClient } from '@tanstack/react-query';
import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import { useFollow } from '@/queries/actions';

/**
 * "+ Follow" at the top of a feed post (owner, 18 Dec 2026, like a social feed). Turns into
 * "Following" after a tap; tapping that unfollows. Guests log in first (useFollow). Every
 * loaded post from the same shop follows along, so the feed never shows both states at once.
 */
export function FollowChip({
  shopId,
  shopName,
  following,
}: {
  shopId: string;
  shopName: string;
  /** From the feed; null for guests (shown as not following). */
  following: boolean | null;
}) {
  const qc = useQueryClient();
  const { toggle, busyId } = useFollow();
  // The server's answer wins; until then the feed's value.
  const [mine, setMine] = useState<boolean | null>(null);
  const on = mine ?? !!following;

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Following ${shopName}. Tap to unfollow` : `Follow ${shopName}`}
      disabled={busyId === shopId}
      onClick={() =>
        toggle(shopId, on, (s) => {
          setMine(s.following);
          qc.setQueriesData<InfiniteData<{ items: FeedItem[] }>>({ queryKey: ['feed'] }, (data) =>
            data
              ? {
                  ...data,
                  pages: data.pages.map((p) => ({
                    ...p,
                    items: p.items.map((i) =>
                      i.shop.id === shopId ? { ...i, following: s.following } : i,
                    ),
                  })),
                }
              : data,
          );
        })
      }
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-sm font-semibold transition-colors disabled:opacity-60',
        on
          ? 'text-muted'
          : 'text-primary-ink active:bg-primary-soft pointer-fine:hover:bg-primary-soft',
      )}
    >
      {on ? (
        <Check className="size-4" aria-hidden strokeWidth={2.5} />
      ) : (
        <Plus className="size-4" aria-hidden strokeWidth={2.5} />
      )}
      {on ? 'Following' : 'Follow'}
    </button>
  );
}
