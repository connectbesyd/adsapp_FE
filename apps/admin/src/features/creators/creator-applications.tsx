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
import {
  Badge,
  type BadgeTone,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Input,
  KeyValue,
  Notice,
  Sheet,
  Spinner,
  Tabs,
} from '@adsapp/ui';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { ExternalLink, Tag, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ReasonDialog } from '@/components/reason-dialog';
import { When } from '@/components/when';
import { adminApi } from '@/lib/api';
import { ago, dateTime } from '@/lib/format';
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
  const q = useInfiniteQuery({
    queryKey: ['creator-applications', status],
    enabled: on,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      adminApi.get<AdminApplicationPage>('/admin/creators/applications', {
        query: { status, ...(pageParam ? { cursor: pageParam } : {}) },
        schema: adminApplicationPageSchema,
      }),
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <Card className="overflow-x-auto px-4 pt-1">
        <Tabs
          label="Application status"
          className="border-none"
          value={status}
          onChange={setStatus}
          items={TABS}
        />
      </Card>
      {q.isPending ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : q.isError ? (
        <Card>
          <ErrorState onRetry={() => void q.refetch()} />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UserCheck className="size-6" />}
            title={status === 'pending' ? 'No applications waiting' : 'No applications here'}
          />
        </Card>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {items.map((a) => (
            <li key={a.id}>
              <Card className="flex h-full flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{a.user.name ?? 'No name'}</p>
                  <Badge tone={TONE[a.status]}>{a.status}</Badge>
                </div>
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
                <p className="text-muted text-sm">
                  {a.home ? `${a.home.name}, ${a.home.district}` : 'No home'} ·{' '}
                  {a.categories.map((c) => c.name).join(', ')}
                </p>
                <p className="text-muted text-sm">
                  Sent <When>{ago(a.createdAt)}</When>
                  {a.reviewedAt && ` · decided ${dateTime(a.reviewedAt)}`}
                </p>
                {a.rejectReason && <p className="text-danger text-sm">Reason: {a.rejectReason}</p>}
                <div className="mt-auto pt-1">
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
      {q.hasNextPage && (
        <Button
          variant="outline"
          className="self-center"
          loading={q.isFetchingNextPage}
          onClick={() => void q.fetchNextPage()}
        >
          Load more
        </Button>
      )}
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

  if (q.isPending)
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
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
      <dl className="grid gap-3 sm:grid-cols-2">
        <KeyValue label="Name">{a.user.name ?? '—'}</KeyValue>
        <KeyValue label="Phone">{a.user.phone ?? '—'}</KeyValue>
        <KeyValue label="Channel">
          <a
            href={a.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-ink inline-flex items-center gap-1 hover:underline"
          >
            {a.channelHandle} <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </KeyValue>
        <KeyValue label="Subscribers (they say)">
          {a.subscribers.toLocaleString('en-IN')}{' '}
          <span className="text-muted text-sm">
            · minimum {a.minSubscribers.toLocaleString('en-IN')}
          </span>
        </KeyValue>
        <KeyValue label="Home">
          {a.home ? `${a.home.name}, ${a.home.district}, ${a.home.state} (${a.home.pincode})` : '—'}
        </KeyValue>
        <KeyValue label="Categories">{a.categories.map((c) => c.name).join(', ')}</KeyValue>
        <KeyValue label="Bio" className="sm:col-span-2">
          {a.bio}
        </KeyValue>
      </dl>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">YouTube Studio screenshots</p>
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
                className="border-line block overflow-hidden rounded-[10px] border"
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
                icon={<Tag />}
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
          {a.status} {a.reviewedAt && `on ${dateTime(a.reviewedAt)}`}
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
