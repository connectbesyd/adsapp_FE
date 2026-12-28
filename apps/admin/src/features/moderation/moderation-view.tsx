'use client';

import {
  type AdminRole,
  type ModerationAction,
  type ModerationGroup,
  type ModerationResolveInput,
} from '@adsapp/shared';
import { Avatar, Button, Card, EmptyState, ErrorState, Field, Select } from '@adsapp/ui';
import Link from 'next/link';
import { useState } from 'react';
import { TabsBar } from '@/components/filters';
import { Flag } from '@/components/icons';
import { LoadMore } from '@/components/load-more';
import { PageHeader } from '@/components/page-header';
import { ContentLoading } from '@/components/page-state';
import { ReasonDialog } from '@/components/reason-dialog';
import { ShopStatusBadge } from '@/components/status';
import { When } from '@/components/when';
import { ReportedPostSheet } from '@/features/shops/reported-post-sheet';
import { ago, plural } from '@/lib/format';
import { ManyReporters, ReasonChips, ReportFold } from './report-parts';
import { ReportTabs } from './report-tabs';

/** Content `remove_content` can take down. Reel requests are removed elsewhere (creator programme). */
const REMOVABLE: string[] = ['offer', 'coupon', 'item'];
/** A coupon goes down with its offer, so only these are suspended. */
const SUSPENDABLE: string[] = ['offer', 'item'];

/** The reported posts an action can be done to, each once however many people reported it. */
function targetsFor(group: ModerationGroup, action: ModerationAction) {
  const types =
    action === 'remove_content' ? REMOVABLE : action === 'suspend_content' ? SUSPENDABLE : [];
  const seen = new Map(
    group.reports
      .filter((r) => types.includes(r.targetType) && r.targetTitle)
      .map((r) => [r.targetId, r]),
  );
  return [...seen.values()];
}

/** Support only asks; the super admin decides. */
const ASK: Partial<Record<ModerationAction, string>> = {
  suspend_content: 'Request suspension',
  remove_content: 'Request removal',
};

const ACTIONS: {
  action: ModerationAction;
  label: string;
  managersOnly: boolean;
  tone: 'primary' | 'danger';
}[] = [
  { action: 'dismiss', label: 'Dismiss', managersOnly: true, tone: 'primary' },
  { action: 'warn', label: 'Warn owner', managersOnly: true, tone: 'primary' },
  { action: 'suspend_content', label: 'Suspend a post', managersOnly: false, tone: 'danger' },
  { action: 'remove_content', label: 'Remove content', managersOnly: false, tone: 'danger' },
  { action: 'pause', label: 'Pause shop', managersOnly: true, tone: 'danger' },
  { action: 'suspend', label: 'Suspend shop', managersOnly: true, tone: 'danger' },
  { action: 'restore', label: 'Restore', managersOnly: true, tone: 'primary' },
];

/**
 * Reports queue (A-11): grouped by shop, most reporters first. Reports
 * never take a shop down by themselves; the 3rd reporter alerts managers.
 * Tapping a report opens the post it is about, to check and act on it there.
 * Support can only request a suspension or removal (an approval for the super admin).
 */
export function ModerationView({
  view,
  onViewChange,
  groups,
  state,
  onRetry,
  hasMore,
  loadingMore,
  onLoadMore,
  role,
  onResolve,
}: {
  view: 'open' | 'handled';
  onViewChange: (v: 'open' | 'handled') => void;
  groups: ModerationGroup[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  role: AdminRole;
  onResolve: (shopId: string, input: ModerationResolveInput) => Promise<void>;
}) {
  const [acting, setActing] = useState<{ group: ModerationGroup; action: ModerationAction } | null>(
    null,
  );
  const [opened, setOpened] = useState<{ shop: ModerationGroup['shop']; targetId: string } | null>(
    null,
  );
  const [content, setContent] = useState('');
  const [contentError, setContentError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Reports"
        subtitle="A report never pauses a shop by itself. Check, then decide."
        below={
          <>
            <ReportTabs />
            <TabsBar
              label="Reports"
              value={view}
              onChange={onViewChange}
              items={[
                { value: 'open', label: 'Open' },
                { value: 'handled', label: 'Handled' },
              ]}
            />
          </>
        }
      />
      {state === 'loading' ? (
        <ContentLoading />
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Flag className="size-6" />}
            title={view === 'open' ? 'No open reports' : 'Nothing handled recently'}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-line flex flex-col divide-y">
            {groups.map((g) => {
              return (
                <li key={g.shop.id} className="flex flex-col gap-4 p-4 sm:p-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-4">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <Avatar name={g.shop.name} size="md" className="rounded-[12px]" />
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/shops/${g.shop.id}`}
                            className="text-[17px] leading-6 font-bold break-words hover:underline"
                          >
                            {g.shop.name}
                          </Link>
                          <ShopStatusBadge shop={g.shop} />
                          <ManyReporters count={g.reporters} />
                        </div>
                        <p className="text-muted text-sm">
                          {g.openReports} open · {plural(g.reporters, 'reporter')} · last{' '}
                          <When>{ago(g.lastReportAt)}</When>
                        </p>
                        <ReasonChips reasons={g.reasons} />
                      </div>
                    </div>
                    {view === 'open' && (
                      <div className="flex flex-wrap gap-2 empty:hidden lg:max-w-1/2 lg:justify-end">
                        {ACTIONS.filter((a) => (role === 'support' ? !a.managersOnly : true))
                          .filter((a) =>
                            a.action === 'restore'
                              ? g.shop.status !== 'live'
                              : a.action === 'pause' || a.action === 'suspend'
                                ? g.shop.status === 'live'
                                : a.action === 'suspend_content' || a.action === 'remove_content'
                                  ? targetsFor(g, a.action).length > 0
                                  : true,
                          )
                          .map((a) => (
                            <Button
                              key={a.action}
                              size="sm"
                              variant={a.tone === 'danger' ? 'danger-soft' : 'outline'}
                              onClick={() => setActing({ group: g, action: a.action })}
                            >
                              {(role === 'support' && ASK[a.action]) || a.label}
                            </Button>
                          ))}
                      </div>
                    )}
                  </div>
                  <ReportFold
                    total={view === 'open' ? g.openReports : undefined}
                    reports={g.reports.map((r) => ({
                      ...r,
                      about:
                        r.targetType !== 'shop' && `${r.targetType}: ${r.targetTitle ?? 'removed'}`,
                      ...(view === 'open' && REMOVABLE.includes(r.targetType) && r.targetTitle
                        ? { onOpen: () => setOpened({ shop: g.shop, targetId: r.targetId }) }
                        : { href: `/shops/${g.shop.id}` }),
                    }))}
                  />
                  {view === 'open' &&
                    role === 'support' &&
                    targetsFor(g, 'remove_content').length === 0 && (
                      <p className="text-muted text-sm">
                        There is no offer, coupon or item to remove here. A manager decides on these
                        reports.
                      </p>
                    )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <LoadMore hasMore={hasMore} loading={loadingMore} onLoadMore={onLoadMore} />
      {opened && (
        <ReportedPostSheet
          shop={opened.shop}
          targetId={opened.targetId}
          role={role}
          onClose={() => setOpened(null)}
        />
      )}
      <ReasonDialog
        open={acting !== null}
        onClose={() => {
          setActing(null);
          setContent('');
          setContentError(null);
        }}
        title={
          acting
            ? `${(role === 'support' && ASK[acting.action]) || ACTIONS.find((a) => a.action === acting.action)!.label}: ${acting.group.shop.name}`
            : ''
        }
        body={
          role === 'support'
            ? 'Nothing changes yet: the super admin gets your request and decides.'
            : acting?.action === 'dismiss'
              ? 'Nothing changes for the shop. Reporters are told.'
              : acting?.action === 'suspend_content'
                ? 'Customers can’t see the post until you restore it on the shop’s page. The owner reads your note, and the people who reported it are told.'
                : 'The owner and the reporters are told the outcome. Your note goes to the owner.'
        }
        confirmLabel={role === 'support' ? 'Send request' : 'Confirm'}
        tone={
          acting &&
          ['pause', 'suspend', 'suspend_content', 'remove_content'].includes(acting.action)
            ? 'danger'
            : 'primary'
        }
        check={() => {
          const picks = acting?.action === 'remove_content' || acting?.action === 'suspend_content';
          if (!picks || content) return true;
          setContentError(
            acting.action === 'remove_content'
              ? 'Pick the offer, coupon or item to remove.'
              : 'Pick the offer or item to suspend.',
          );
          return false;
        }}
        onConfirm={async (note) => {
          if (!acting) return;
          const target = targetsFor(acting.group, acting.action).find(
            (r) => r.targetId === content,
          );
          await onResolve(acting.group.shop.id, {
            action: acting.action,
            note,
            ...(target
              ? {
                  content: {
                    type: target.targetType as 'offer' | 'coupon' | 'item',
                    id: target.targetId,
                  },
                }
              : {}),
          });
        }}
      >
        {(acting?.action === 'remove_content' || acting?.action === 'suspend_content') && (
          <Field
            label={acting.action === 'remove_content' ? 'What to remove' : 'What to suspend'}
            required
            error={contentError ?? undefined}
          >
            {(p) => (
              <Select
                {...p}
                icon={<Flag />}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setContentError(null);
                }}
              >
                <option value="">
                  {acting.action === 'remove_content'
                    ? 'Pick what to remove'
                    : 'Pick what to suspend'}
                </option>
                {targetsFor(acting.group, acting.action).map((r) => (
                  <option key={r.targetId} value={r.targetId}>
                    {r.targetType}: {r.targetTitle}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
      </ReasonDialog>
    </div>
  );
}
