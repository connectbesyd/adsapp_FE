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
import { CardGrid } from '@/components/tiles';
import { When } from '@/components/when';
import { ago, plural } from '@/lib/format';
import { ManyReporters, ReasonChips, ReportList } from './report-parts';
import { ReportTabs } from './report-tabs';

/** Content `remove_content` can take down. Reel requests are removed elsewhere (creator programme). */
const REMOVABLE: string[] = ['offer', 'coupon', 'item'];

const ACTIONS: {
  action: ModerationAction;
  label: string;
  managersOnly: boolean;
  tone: 'primary' | 'danger';
}[] = [
  { action: 'dismiss', label: 'Dismiss', managersOnly: true, tone: 'primary' },
  { action: 'warn', label: 'Warn owner', managersOnly: true, tone: 'primary' },
  { action: 'remove_content', label: 'Remove content', managersOnly: false, tone: 'danger' },
  { action: 'pause', label: 'Pause shop', managersOnly: true, tone: 'danger' },
  { action: 'suspend', label: 'Suspend shop', managersOnly: true, tone: 'danger' },
  { action: 'restore', label: 'Restore', managersOnly: true, tone: 'primary' },
];

/**
 * Reports queue (A-11): grouped by shop, most reporters first. Reports
 * never take a shop down by themselves; the 3rd reporter alerts managers.
 * Support can only request content removal (an approval for the super admin).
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
  const [content, setContent] = useState('');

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
        <CardGrid>
          {groups.map((g) => {
            const contentTargets = g.reports.filter(
              (r) => REMOVABLE.includes(r.targetType) && r.targetTitle,
            );
            return (
              <Card key={g.shop.id} className="flex flex-col gap-4 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={g.shop.name} size="md" className="rounded-[12px]" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/shops/${g.shop.id}`}
                        className="text-[17px] leading-6 font-bold break-words hover:underline"
                      >
                        {g.shop.name}
                      </Link>
                      <ShopStatusBadge status={g.shop.status} />
                      <ManyReporters count={g.reporters} />
                    </div>
                    <p className="text-muted text-sm">
                      {g.openReports} open · {plural(g.reporters, 'reporter')} · last{' '}
                      <When>{ago(g.lastReportAt)}</When>
                    </p>
                    <ReasonChips reasons={g.reasons} />
                  </div>
                </div>
                <ReportList
                  reports={g.reports.map((r) => ({
                    ...r,
                    about:
                      r.targetType !== 'shop' && `${r.targetType}: ${r.targetTitle ?? 'removed'}`,
                  }))}
                />
                {view === 'open' && (
                  <div className="flex flex-wrap gap-2">
                    {ACTIONS.filter((a) => (role === 'support' ? !a.managersOnly : true))
                      .filter((a) =>
                        a.action === 'restore'
                          ? g.shop.status !== 'live'
                          : a.action === 'pause' || a.action === 'suspend'
                            ? g.shop.status === 'live'
                            : true,
                      )
                      .map((a) => (
                        <Button
                          key={a.action}
                          size="sm"
                          variant={a.tone === 'danger' ? 'danger-soft' : 'outline'}
                          onClick={() => setActing({ group: g, action: a.action })}
                        >
                          {role === 'support' && a.action === 'remove_content'
                            ? 'Request removal'
                            : a.label}
                        </Button>
                      ))}
                  </div>
                )}
                {acting?.group.shop.id === g.shop.id &&
                  acting.action === 'remove_content' &&
                  contentTargets.length === 0 && (
                    <p className="text-muted text-sm">
                      No reported offer, coupon or item to remove here.
                    </p>
                  )}
              </Card>
            );
          })}
        </CardGrid>
      )}
      <LoadMore hasMore={hasMore} loading={loadingMore} onLoadMore={onLoadMore} />
      <ReasonDialog
        open={acting !== null}
        onClose={() => {
          setActing(null);
          setContent('');
        }}
        title={
          acting
            ? `${ACTIONS.find((a) => a.action === acting.action)!.label}: ${acting.group.shop.name}`
            : ''
        }
        body={
          acting?.action === 'dismiss'
            ? 'Nothing changes for the shop. Reporters are told.'
            : 'The owner and the reporters are told the outcome. Your note goes to the owner.'
        }
        confirmLabel={
          role === 'support' && acting?.action === 'remove_content' ? 'Send request' : 'Confirm'
        }
        tone={
          acting && ['pause', 'suspend', 'remove_content'].includes(acting.action)
            ? 'danger'
            : 'primary'
        }
        onConfirm={async (note) => {
          if (!acting) return;
          const target = acting.group.reports.find((r) => r.id === content);
          await onResolve(acting.group.shop.id, {
            action: acting.action,
            note,
            ...(acting.action === 'remove_content' && target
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
        {acting?.action === 'remove_content' && (
          <Field label="What to remove" required>
            {(p) => (
              <Select
                {...p}
                icon={<Flag />}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              >
                <option value="">Pick a reported offer, coupon or item</option>
                {acting.group.reports
                  .filter((r) => REMOVABLE.includes(r.targetType) && r.targetTitle)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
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
