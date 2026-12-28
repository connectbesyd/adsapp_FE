'use client';

import { type ReportReason } from '@adsapp/shared';
import { Badge, cn, Img } from '@adsapp/ui';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useId, useState } from 'react';
import { Alert } from '@/components/icons';
import { dateTime, plural } from '@/lib/format';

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

/** A reason's text; an unknown one (newer server) shows as it came. */
export const reasonText = (r: string) => REASON_TEXT[r as ReportReason] ?? r;

/** Three different people: the point where managers are alerted. */
export function ManyReporters({ count }: { count: number }) {
  if (count < 3) return null;
  return (
    <Badge tone="danger">
      <Alert className="size-3.5" /> {count} people reported
    </Badge>
  );
}

/** "Fake shop × 5", one chip per reason. */
export function ReasonChips({ reasons }: { reasons: { reason: string; count: number }[] }) {
  if (reasons.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {reasons.map((r) => (
        <Badge key={r.reason} tone="neutral">
          {reasonText(r.reason)} × {r.count}
        </Badge>
      ))}
    </div>
  );
}

export interface ReportLine {
  id: string;
  reason: string;
  note: string | null;
  createdAt: string;
  reporter: { name: string | null; canReport?: boolean };
  photo?: { url: string } | null;
  resolutionNote?: string | null;
  /** After the reason: what was reported, or the report's state. */
  about?: ReactNode;
  /** Tapping the report opens what it is about: here (`onOpen`) or on its page (`href`). */
  onOpen?: () => void;
  href?: string;
}

/**
 * The reports behind a "Read 5 reports" arrow, so a card with many stays short. Used wherever
 * reports show: the three queues and a shop's posts.
 */
export function ReportFold({
  reports,
  total = reports.length,
  before,
  defaultOpen = false,
  danger = false,
}: {
  reports: ReportLine[];
  /** How many there are, when the server sends only the newest. */
  total?: number;
  /** Left of the arrow, e.g. the reason chips. */
  before?: ReactNode;
  defaultOpen?: boolean;
  /** On a light red block instead of a grey one. */
  danger?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const listId = useId();
  if (reports.length === 0) return before;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {before}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
          className="text-primary-ink inline-flex min-h-8 items-center gap-1 text-sm font-semibold hover:underline pointer-coarse:min-h-11"
        >
          {open ? 'Hide' : 'Read'} {plural(total, 'report')}
          <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
        </button>
      </div>
      <div id={listId} hidden={!open} className="flex flex-col gap-2 [&[hidden]]:hidden">
        {open && <ReportList reports={reports} danger={danger} />}
        {open && total > reports.length && <p className="text-muted text-xs">The newest {reports.length} are shown.</p>}
      </div>
    </div>
  );
}

/** The whole row opens what was reported; the photo in it keeps its own link. */
function RowLink({ report: r, children }: { report: ReportLine; children: ReactNode }) {
  const className = 'text-left after:absolute after:inset-0 group-hover:underline';
  if (r.onOpen) {
    return (
      <button type="button" onClick={r.onOpen} className={className}>
        {children}
      </button>
    );
  }
  if (r.href) {
    return (
      <Link href={r.href} className={className}>
        {children}
      </Link>
    );
  }
  return children;
}

/** The reports of one shop, event or video, on a tinted block. */
function ReportList({ reports, danger }: { reports: ReportLine[]; danger: boolean }) {
  return (
    <ul className={cn('flex flex-col divide-y rounded-[14px] px-4', danger ? 'bg-danger-soft divide-danger/20' : 'bg-subtle divide-line')}>
      {reports.map((r) => (
        <li key={r.id} className="group relative flex items-center gap-3 py-3 text-sm">
          {r.photo && (
            <a href={r.photo.url} target="_blank" rel="noopener noreferrer" className="relative z-10 shrink-0 self-start">
              <Img src={r.photo.url} alt="Photo with the report" className="size-16 rounded-[12px] object-cover" />
            </a>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 break-words">
            <p className="font-bold">
              <RowLink report={r}>
                {reasonText(r.reason)}
                {r.about && <span className="text-muted font-normal"> · {r.about}</span>}
              </RowLink>
            </p>
            {r.note && <p>“{r.note}”</p>}
            <p className="text-muted text-xs">
              {r.reporter.name ?? 'A user'}
              {r.reporter.canReport === false && ' (lost report option)'} · {dateTime(r.createdAt)}
            </p>
            {r.resolutionNote && <p className="text-muted text-xs">Outcome: {r.resolutionNote}</p>}
          </div>
          {(r.onOpen || r.href) && <ChevronRight className="text-muted size-5 shrink-0" aria-hidden />}
        </li>
      ))}
    </ul>
  );
}
