'use client';

import { type AdminCreator, type AdminCreatorPage, adminCreatorPageSchema } from '@adsapp/shared';
import { Avatar, Badge, type BadgeTone, Button, Card, EmptyState, ErrorState } from '@adsapp/ui';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { TabsBar } from '@/components/filters';
import { Clapperboard } from '@/components/icons';
import { LoadMore } from '@/components/load-more';
import { HeaderMore } from '@/components/page-header';
import { ContentLoading } from '@/components/page-state';
import { PlaceBox, type PlacePick } from '@/components/place-box';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge, words } from '@/components/status';
import { ClosestNote, SuggestBox, suggestRows } from '@/components/suggest-box';
import { adminApi } from '@/lib/api';
import { date, rupees } from '@/lib/format';
import { useAct } from '@/lib/queries';
import { useAdminSession } from '@/lib/session';
import { useDebounced } from '@/lib/use-debounced';
import { CreatorEarningsSheet } from './creator-earnings-sheet';

type Status = 'active' | 'revoked' | 'blocked';
type Action =
  | { kind: 'status'; action: 'revoke' | 'block' | 'restore' }
  | { kind: 'code'; action: 'off' | 'on' | 'replace' };

const TABS: { value: Status; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'revoked', label: 'Revoked' },
  { value: 'blocked', label: 'Blocked' },
];
const TONE: Record<AdminCreator['status'], BadgeTone> = {
  active: 'success',
  revoked: 'warning',
  blocked: 'danger',
  deleted: 'neutral',
};
const LABEL: Record<Action['action'], string> = {
  revoke: 'Revoke',
  block: 'Block',
  restore: 'Restore',
  off: 'Code off',
  on: 'Code on',
  replace: 'New code',
};
const EXPLAIN: Record<Action['action'], string> = {
  revoke: 'Their code stops, their reels leave the feed and they can’t post. They may apply again.',
  block: 'Like revoke, and they can never apply again.',
  restore: 'They become an active creator again.',
  off: 'New sign-ups can’t use the code. Reels stay.',
  on: 'The code works again.',
  replace: 'The old code stops at once and they get a new number.',
};

/** Approved creators (CR-16): code, points, sign-ups, reels, shop shares; revoke, block, restore; code off/on/replace. */
export function CreatorsList() {
  const on = useAdminSession().status === 'authenticated';
  const [status, setStatus] = useState<Status>('active');
  const [text, setText] = useState('');
  const [place, setPlace] = useState<PlacePick | null>(null);
  const typed = text.trim();
  const q = useDebounced(typed, 300);
  const list = useInfiniteQuery({
    queryKey: ['creators', status, q, place],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      adminApi.get<AdminCreatorPage>('/admin/creators', {
        query: {
          status,
          ...(q.length >= 2 ? { q } : {}),
          ...(place ? { district: place.district, state: place.state } : {}),
          ...(pageParam ? { cursor: pageParam } : {}),
        },
        schema: adminCreatorPageSchema,
      }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
  const act = useAct();
  const [acting, setActing] = useState<{ creator: AdminCreator; act: Action } | null>(null);
  const [earningsOf, setEarningsOf] = useState<AdminCreator | null>(null);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const searching = q !== typed || list.isPlaceholderData;
  const closestTo = list.data?.pages[0]?.closest && !list.isPlaceholderData ? q : null;

  const actions = (c: AdminCreator): Action[] => {
    const out: Action[] = [];
    if (c.status === 'active')
      out.push({ kind: 'status', action: 'revoke' }, { kind: 'status', action: 'block' });
    if (c.status === 'revoked' || c.status === 'blocked')
      out.push({ kind: 'status', action: 'restore' });
    if (c.status === 'active' && c.code) {
      out.push(
        c.code.status === 'active'
          ? { kind: 'code', action: 'off' }
          : { kind: 'code', action: 'on' },
      );
      out.push({ kind: 'code', action: 'replace' });
    }
    return out;
  };

  return (
    <div className="flex flex-col gap-4">
      <HeaderMore className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <TabsBar label="Creator status" value={status} onChange={setStatus} items={TABS} />
        </div>
        <div className="flex gap-2 max-sm:flex-col">
          <SuggestBox
            aria-label="Search name, channel or code"
            placeholder="Search name, channel or code"
            maxLength={60}
            value={text}
            onChange={setText}
            loading={searching && typed.length >= 2}
            items={suggestRows(items, typed.length >= 2 ? typed : '', !searching, (c) => `${c.name ?? ''} ${c.channelHandle ?? ''}`).map(
              (c) => ({
                key: c.id,
                label: c.name ?? c.channelHandle ?? 'Creator',
                sub: [c.name && c.channelHandle, c.code?.code, c.home?.district].filter(Boolean).join(' · '),
                icon: <Avatar name={c.name ?? 'Creator'} size="sm" />,
                group: closestTo && !searching ? 'Did you mean' : 'Creators',
              }),
            )}
            onPick={(c) => setText(c.label)}
            className="lg:w-72"
          />
          <PlaceBox only="district" placeholder="Home district" value={place} onChange={setPlace} className="lg:w-56" />
        </div>
      </HeaderMore>
      <ClosestNote q={closestTo} />
      {list.isPending ? (
        <ContentLoading />
      ) : list.isError ? (
        <Card>
          <ErrorState onRetry={() => void list.refetch()} />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon={<Clapperboard className="size-6" />} title="No creators here" />
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {items.map((c) => (
            <li key={c.id}>
              <Card className="flex h-full flex-col gap-3 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={c.name ?? 'Deleted account'} size="md" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-[17px] leading-6 font-bold break-words">
                      {c.name ?? 'Deleted account'}
                    </p>
                    {c.channelUrl && (
                      <a
                        href={c.channelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-ink inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline"
                      >
                        {c.channelHandle} <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                    )}
                    <p className="text-muted text-sm">
                      {c.home ? `${c.home.name}, ${c.home.district}` : 'No home'} · approved{' '}
                      {date(c.approvedAt)}
                    </p>
                  </div>
                  <StatusBadge tone={TONE[c.status]}>{words(c.status)}</StatusBadge>
                </div>
                {c.code && (
                  <Badge tone={c.code.status === 'active' ? 'primary' : 'neutral'} className="w-fit">
                    <span className="font-mono">{c.code.code}</span>
                    {c.code.status !== 'active' && ` · ${c.code.status}`}
                  </Badge>
                )}
                <dl className="bg-subtle grid grid-cols-2 gap-x-3 gap-y-3 rounded-[14px] p-4 sm:grid-cols-3">
                  <Figure label="Points" value={c.points} />
                  <Figure label="Sign-ups, 7 days" value={c.signups7Days} />
                  <Figure label="Sign-ups, 30 days" value={c.signups30Days} />
                  <Figure label="Live reels" value={c.liveReels} />
                  <Figure label="Shares earned" value={rupees(c.earnings.earned)} />
                  <Figure label="Shares pending" value={rupees(c.earnings.pending)} />
                  {/* An API older than the panel doesn't send these two. */}
                  {c.earnings.paid !== undefined && <Figure label="Paid to them" value={rupees(c.earnings.paid)} />}
                  {c.earnings.due !== undefined && <Figure label="Due now" value={rupees(Math.max(0, c.earnings.due))} />}
                </dl>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setEarningsOf(c)}>
                    Shop shares
                  </Button>
                  {actions(c).map((a) => (
                    <Button
                      key={a.action}
                      size="sm"
                      variant={
                        a.action === 'restore' || a.action === 'on'
                          ? 'primary'
                          : a.action === 'block' || a.action === 'revoke'
                            ? 'danger-soft'
                            : 'outline'
                      }
                      onClick={() => setActing({ creator: c, act: a })}
                    >
                      {LABEL[a.action]}
                    </Button>
                  ))}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <LoadMore
        hasMore={list.hasNextPage}
        loading={list.isFetchingNextPage}
        onLoadMore={() => void list.fetchNextPage()}
      />
      <CreatorEarningsSheet creator={earningsOf} onClose={() => setEarningsOf(null)} />
      <ReasonDialog
        open={acting !== null}
        onClose={() => setActing(null)}
        title={
          acting
            ? `${LABEL[acting.act.action]}: ${acting.creator.name ?? acting.creator.channelHandle ?? ''}`
            : ''
        }
        body={
          acting
            ? `${EXPLAIN[acting.act.action]} The creator is told; your reason is logged.`
            : undefined
        }
        tone={
          acting?.act.action === 'restore' || acting?.act.action === 'on' ? 'primary' : 'danger'
        }
        confirmLabel={acting ? LABEL[acting.act.action] : 'Confirm'}
        onConfirm={async (reason) => {
          if (!acting) return;
          const { creator, act: a } = acting;
          const path =
            a.kind === 'status'
              ? `/admin/creators/${creator.id}/${a.action}`
              : `/admin/creators/${creator.id}/code/${a.action}`;
          await act(() => adminApi.post(path, { reason }), ['creators'], 'Done');
          setActing(null);
        }}
      />
    </div>
  );
}

function Figure({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="text-[15px] font-bold break-words tabular-nums">
        {typeof value === 'number' ? value.toLocaleString('en-IN') : value}
      </dd>
    </div>
  );
}
