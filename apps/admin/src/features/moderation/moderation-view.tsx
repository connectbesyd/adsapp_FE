'use client';

import {
  type AdminRole,
  type ModerationAction,
  type ModerationGroup,
  type ModerationResolveInput,
  type ReportReason,
} from '@adsapp/shared';
import { Badge, Button, Card, EmptyState, Field, Img, Select, Tabs } from '@adsapp/ui';
import { AlertTriangle, Flag } from 'lucide-react';
import { useState } from 'react';
import { LoadMore } from '@/components/load-more';
import { PageHeader } from '@/components/page-header';
import { ReasonDialog } from '@/components/reason-dialog';
import { ShopStatusBadge } from '@/components/status';
import { When } from '@/components/when';
import { ago, dateTime } from '@/lib/format';
import { ReportTabs } from './report-tabs';

export const REASON_TEXT: Record<ReportReason, string> = {
  fake_shop: 'Fake shop',
  wrong_location: 'Not at this location',
  offer_not_honoured: 'Offer not honoured',
  banned_items: 'Banned or wrong items',
  offensive: 'Offensive',
  duplicate: 'Duplicate',
  spam: 'Spam',
  misleading: 'Fake or misleading',
  wrong_place_or_date: 'Wrong place or date',
  not_my_video: 'Reposted without permission',
  copyright: 'Copyright',
  unsafe_work: 'Unsafe or illegal work',
  other: 'Other',
};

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
  hasMore,
  loadingMore,
  onLoadMore,
  role,
  onResolve,
}: {
  view: 'open' | 'handled';
  onViewChange: (v: 'open' | 'handled') => void;
  groups: ModerationGroup[];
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
      />
      <ReportTabs />
      <Card className="px-4 pt-1">
        <Tabs
          label="Reports"
          className="border-none"
          value={view}
          onChange={onViewChange}
          items={[
            { value: 'open', label: 'Open' },
            { value: 'handled', label: 'Handled' },
          ]}
        />
      </Card>
      {groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Flag className="size-6" />}
            title={view === 'open' ? 'No open reports' : 'Nothing handled recently'}
          />
        </Card>
      ) : (
        groups.map((g) => {
          const contentTargets = g.reports.filter(
            (r) => REMOVABLE.includes(r.targetType) && r.targetTitle,
          );
          return (
            <Card key={g.shop.id} className="flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/shops/${g.shop.id}`}
                      className="text-lg font-semibold hover:underline"
                    >
                      {g.shop.name}
                    </a>
                    <ShopStatusBadge status={g.shop.status} />
                    {g.reporters >= 3 && (
                      <Badge tone="danger">
                        <AlertTriangle className="size-3" aria-hidden /> {g.reporters} people
                        reported
                      </Badge>
                    )}
                  </div>
                  <p className="text-muted text-sm">
                    {g.openReports} open · {g.reporters} reporters · last{' '}
                    <When>{ago(g.lastReportAt)}</When>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {g.reasons.map((r) => (
                      <Badge key={r.reason} tone="neutral">
                        {REASON_TEXT[r.reason]} × {r.count}
                      </Badge>
                    ))}
                  </div>
                </div>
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
              </div>
              <ul className="divide-line rounded-card border-line flex flex-col divide-y border">
                {g.reports.map((r) => (
                  <li key={r.id} className="flex gap-3 p-3">
                    {r.photo && (
                      <a
                        href={r.photo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0"
                      >
                        <Img
                          src={r.photo.url}
                          alt="Photo with the report"
                          className="size-16 rounded-[8px] object-cover"
                        />
                      </a>
                    )}
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-semibold">
                        {REASON_TEXT[r.reason]}
                        {r.targetType !== 'shop' && (
                          <span className="text-muted font-normal">
                            {' '}
                            · {r.targetType}: {r.targetTitle ?? 'removed'}
                          </span>
                        )}
                      </p>
                      {r.note && <p className="text-ink">“{r.note}”</p>}
                      <p className="text-muted">
                        {r.reporter.name ?? 'A user'}
                        {!r.reporter.canReport && ' (lost report option)'} · {dateTime(r.createdAt)}
                      </p>
                      {r.resolutionNote && (
                        <p className="text-muted">Outcome: {r.resolutionNote}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {acting?.group.shop.id === g.shop.id &&
                acting.action === 'remove_content' &&
                contentTargets.length === 0 && (
                  <p className="text-muted text-sm">
                    No reported offer, coupon or item to remove here.
                  </p>
                )}
            </Card>
          );
        })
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
