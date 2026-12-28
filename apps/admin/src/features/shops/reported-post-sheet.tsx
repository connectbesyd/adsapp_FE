'use client';

import { type AdminRole } from '@adsapp/shared';
import { EmptyState, ErrorState, Sheet, Skeleton } from '@adsapp/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Flag } from '@/components/icons';
import { useShopPosts } from '@/lib/queries';
import { type ActingOn, PostActionDialog, PostButtons, PostInfo, PostReports, usePostAct } from './shop-posts';

/**
 * One reported post, opened from the Reports page (A-11): its pictures and text, every report
 * about it, and the same buttons as on the shop's page. `targetId` is what was reported; for a
 * coupon the post is its offer.
 */
export function ReportedPostSheet({ shop, targetId, role, onClose }: { shop: { id: string; slug: string; name: string }; targetId: string; role: AdminRole; onClose: () => void }) {
  const q = useShopPosts(shop.id, 'reported');
  const act = usePostAct(shop.id);
  const [acting, setActing] = useState<ActingOn | null>(null);
  const post = q.data?.pages.flatMap((p) => p.posts).find((p) => p.id === targetId || p.reports.some((r) => r.targetId === targetId));

  // Most reported first, 20 a page: the post can be further down.
  const { hasNextPage, isFetching, isError, fetchNextPage } = q;
  const searching = !post && hasNextPage && !isError;
  useEffect(() => {
    if (searching && !isFetching) void fetchNextPage();
  }, [searching, isFetching, fetchNextPage]);

  return (
    <>
      <Sheet
        open
        onClose={onClose}
        title="Reported post"
        description={shop.name}
        size="lg"
        footer={
          post && post.actions.length > 0 ? (
            <PostButtons post={post} role={role} onAct={(action) => setActing({ post, action })} className="w-full sm:w-auto" />
          ) : undefined
        }
      >
        {post ? (
          <div className="flex flex-col gap-4">
            <PostInfo post={post} slug={shop.slug} showKind large />
            <PostReports post={post} defaultOpen />
          </div>
        ) : isError ? (
          <ErrorState onRetry={() => void q.refetch()} />
        ) : q.isPending || searching ? (
          <Skeleton className="h-56" />
        ) : (
          <EmptyState
            icon={<Flag className="size-6" />}
            title="No open reports on this post now"
            body="Somebody may have handled it just now, or the shop took it down."
            action={
              <Link href={`/shops/${shop.id}`} className="text-primary-ink text-sm font-semibold hover:underline">
                Open the shop
              </Link>
            }
          />
        )}
      </Sheet>
      <PostActionDialog
        acting={acting}
        role={role}
        onClose={() => setActing(null)}
        onAct={async (p, action, note) => {
          await act(p, action, note);
          onClose();
        }}
      />
    </>
  );
}
