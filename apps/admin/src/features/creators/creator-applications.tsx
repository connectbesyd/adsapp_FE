'use client';

import {
  type AdminApplication,
  type AdminApplicationDetail,
  adminApplicationDetailSchema,
  type AdminApplicationPage,
  adminApplicationPageSchema,
  creatorNamePartSchema,
} from '@adsapp/shared';
import { errorMessage } from '@adsapp/api';
import { Avatar, type BadgeTone, Button, Card, EmptyState, ErrorState, Field, Input, Notice, Sheet, Skeleton } from '@adsapp/ui';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { ExternalLink, Tag as TagLine } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { TabsBar, TabsWithSearch } from '@/components/filters';
import { Clapperboard, FileText, IdCard, MapPin, Phone, Tag, UserRound, Users } from '@/components/icons';
import { ListSearchBox, SearchNote } from '@/components/list-search';
import { LoadMore } from '@/components/load-more';
import { HeaderMore } from '@/components/page-header';
import { ContentLoading } from '@/components/page-state';
import { ReasonDialog } from '@/components/reason-dialog';
import { StatusBadge, words } from '@/components/status';
import { InfoRow } from '@/components/tiles';
import { When } from '@/components/when';
import { adminApi } from '@/lib/api';
import { ago, dateTime } from '@/lib/format';
import { keepWithin, nothingFound, useListSearch } from '@/lib/list-search';
import { useAct } from '@/lib/queries';
import { useAdminSession } from '@/lib/session';

type AppStatus = AdminApplication['status'];
const TABS: { value: AppStatus; label: string }[] = [
  { value: 'pending', label: 'Waiting' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];
const TONE: Record<AppStatus, BadgeTone> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
};

/**
 * Creator applications (CR-15): oldest waiting first. A manager opens one,
 * checks the YouTube Studio screenshots (5-minute signed links) against the
 * public channel, then approves (the code's name part can be changed) or
 * rejects with a reason the applicant sees.
 */
export function CreatorApplications() {
  const on = useAdminSession().status === 'authenticated';
  const [status, setStatus] = useState<AppStatus>('pending');
  const [open, setOpen] = useState<string | null>(null);
  const searched = useListSearch();
  const q = useInfiniteQuery({
    queryKey: ['creator-applications', status, searched.q],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      adminApi.get<AdminApplicationPage>('/admin/creators/applications', {
        query: {
          status,
          ...(searched.q ? { q: searched.q } : {}),
          ...(pageParam ? { cursor: pageParam } : {}),
        },
        schema: adminApplicationPageSchema,
      }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
    placeholderData: keepWithin(status),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const search = searched.of(q);
  const none = nothingFound(
    search,
    status === 'pending' ? 'No applications waiting' : 'No applications here',
    `Only “${TABS.find((t) => t.value === status)?.label}” was searched. Look under the other tabs too.`,
  );

  return (
    <div className="flex flex-col gap-4">
      <HeaderMore>
        <TabsWithSearch
          tabs={
            <TabsBar label="Application status" value={status} onChange={setStatus} items={TABS} />
          }
          search={
            <ListSearchBox
              search={search}
              label="Search applications"
              placeholder="Name, channel or phone"
              heading="Open an application"
              rows={items}
              item={(a) => ({
                key: a.id,
                label: a.user.name ?? a.channelHandle,
                sub: [a.user.name && a.channelHandle, a.home?.district].filter(Boolean).join(' · '),
                icon: <Avatar name={a.user.name ?? 'Creator'} size="sm" />,
              })}
              onPick={(a) => setOpen(a.key)}
            />
          }
        />
      </HeaderMore>
      <SearchNote search={search} />
      {q.isPending ? (
        <ContentLoading />
      ) : q.isError ? (
        <Card>
          <ErrorState onRetry={() => void q.refetch()} />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<IdCard className="size-6" />}
            title={none.title}
            body={none.body}
          />
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {items.map((a) => (
            <li key={a.id}>
              <Card className="flex h-full flex-col gap-2.5 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={a.user.name ?? 'Creator'} size="md" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-[17px] leading-6 font-bold break-words">
                      {a.user.name ?? 'No name'}
                    </p>
                    <p className="text-sm">
                      <a
                        href={a.channelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-ink inline-flex items-center gap-1 font-semibold hover:underline"
                      >
                        {a.channelHandle} <ExternalLink className="size-3.5" aria-hidden />
                      </a>{' '}
                      <span className="text-muted">
                        · {a.subscribers.toLocaleString('en-IN')} subscribers
                      </span>
                    </p>
                  </div>
                  <StatusBadge tone={TONE[a.status]}>{words(a.status)}</StatusBadge>
                </div>
                <p className="text-muted text-sm">
                  {a.home ? `${a.home.name}, ${a.home.district}` : 'No home'} ·{' '}
                  {a.categories.map((c) => c.name).join(', ')}
                </p>
                <p className="text-muted text-sm">
                  Sent <When>{ago(a.createdAt)}</When>
                  {a.reviewedAt && ` · decided ${dateTime(a.reviewedAt)}`}
                </p>
                {a.rejectReason && <p className="text-danger text-sm">Reason: {a.rejectReason}</p>}
                <div className="mt-auto pt-2">
                  <Button
                    size="sm"
                    variant={a.status === 'pending' ? 'primary' : 'outline'}
                    onClick={() => setOpen(a.id)}
                  >
                    {a.status === 'pending' ? 'Review' : 'View'}
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <LoadMore
        hasMore={q.hasNextPage}
        loading={q.isFetchingNextPage}
        onLoadMore={() => void q.fetchNextPage()}
      />
      <Sheet
        open={open !== null}
        onClose={() => setOpen(null)}
        title="Creator application"
        size="lg"
      >
        {open && <ApplicationDetail id={open} onDone={() => setOpen(null)} />}
      </Sheet>
    </div>
  );
}

function ApplicationDetail({ id, onDone }: { id: string; onDone: () => void }) {
  const q = useQuery({
    queryKey: ['creator-application', id],
    queryFn: () =>
      adminApi.get<AdminApplicationDetail>(`/admin/creators/applications/${id}`, {
        schema: adminApplicationDetailSchema,
      }),
    // The screenshot links last 5 minutes: fetch fresh ones each time.
    staleTime: 0,
    gcTime: 0,
  });
  const act = useAct();
  const [namePart, setNamePart] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  if (q.isPending) return <Skeleton className="h-80" />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  const a = q.data;
  const part = namePart ?? a.proposedNamePart;

  async function approve() {
    const parsed = creatorNamePartSchema.safeParse(part);
    if (!parsed.success) return setNameError('3 to 8 letters A–Z');
    setNameError(null);
    setApproving(true);
    try {
      await act(
        () =>
          adminApi.post(
            `/admin/creators/applications/${id}/approve`,
            parsed.data === a.proposedNamePart ? {} : { namePart: parsed.data },
          ),
        ['creator-applications', 'creators'],
        'Approved: the creator is told',
      );
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setApproving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <InfoRow icon={UserRound} label="Name">
          {a.user.name ?? '—'}
        </InfoRow>
        <InfoRow icon={Phone} label="Phone">
          {a.user.phone ?? '—'}
        </InfoRow>
        <InfoRow icon={Clapperboard} label="Channel">
          <a
            href={a.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-ink inline-flex items-center gap-1 hover:underline"
          >
            {a.channelHandle} <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </InfoRow>
        <InfoRow icon={Users} label="Subscribers (they say)">
          {a.subscribers.toLocaleString('en-IN')}{' '}
          <span className="text-muted font-normal">
            · minimum {a.minSubscribers.toLocaleString('en-IN')}
          </span>
        </InfoRow>
        <InfoRow icon={MapPin} label="Home">
          {a.home ? `${a.home.name}, ${a.home.district}, ${a.home.state} (${a.home.pincode})` : '—'}
        </InfoRow>
        <InfoRow icon={Tag} label="Categories">
          {a.categories.map((c) => c.name).join(', ')}
        </InfoRow>
        <InfoRow icon={FileText} label="Bio" className="sm:col-span-2">
          {a.bio}
        </InfoRow>
      </dl>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold">YouTube Studio screenshots</p>
        {a.screenshots.length === 0 ? (
          <p className="text-muted text-sm">Deleted after the decision.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {a.screenshots.map((url, i) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="border-line block overflow-hidden rounded-[12px] border"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- a private 5-minute signed link, not a CDN image */}
                <img
                  src={url}
                  alt={`Screenshot ${i + 1}`}
                  className="aspect-[3/4] w-full object-cover"
                />
              </a>
            ))}
          </div>
        )}
        <p className="text-muted text-xs">
          Links work for 5 minutes. Close and open again for fresh ones.
        </p>
      </div>

      {a.status === 'pending' ? (
        <>
          <Notice tone="info">
            Open the channel and check the subscriber count and the analytics match the screenshots.
          </Notice>
          <Field
            label="Code name part"
            required
            error={nameError ?? undefined}
            hint={`The code will look like ${part.toUpperCase()}-25-W.`}
          >
            {(p) => (
              <Input
                icon={<TagLine />}
                {...p}
                value={part}
                maxLength={8}
                onChange={(e) => setNamePart(e.target.value.toUpperCase())}
              />
            )}
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button loading={approving} onClick={() => void approve()}>
              Approve
            </Button>
            <Button variant="danger-soft" onClick={() => setRejecting(true)}>
              Reject
            </Button>
          </div>
        </>
      ) : (
        <p className="text-muted text-sm">
          {words(a.status)} {a.reviewedAt && `on ${dateTime(a.reviewedAt)}`}
          {a.rejectReason && ` · ${a.rejectReason}`}
        </p>
      )}

      <ReasonDialog
        open={rejecting}
        onClose={() => setRejecting(false)}
        title={`Reject ${a.channelHandle}`}
        body="The applicant sees your reason. They can apply again after the waiting days."
        confirmLabel="Reject"
        onConfirm={async (reason) => {
          await act(
            () => adminApi.post(`/admin/creators/applications/${id}/reject`, { reason }),
            ['creator-applications'],
            'Rejected',
          );
          setRejecting(false);
          onDone();
        }}
      />
    </div>
  );
}
