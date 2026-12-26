import { type ReportReason } from '@adsapp/shared';
import { Badge, Img } from '@adsapp/ui';
import { type ReactNode } from 'react';
import { Alert } from '@/components/icons';
import { dateTime } from '@/lib/format';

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
}

/** The reports of one shop, event or video, on a light grey block. */
export function ReportList({ reports }: { reports: ReportLine[] }) {
  return (
    <ul className="divide-line bg-subtle flex flex-col divide-y rounded-[14px] px-4">
      {reports.map((r) => (
        <li key={r.id} className="flex gap-3 py-3 text-sm">
          {r.photo && (
            <a href={r.photo.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
              <Img src={r.photo.url} alt="Photo with the report" className="size-16 rounded-[12px] object-cover" />
            </a>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 break-words">
            <p className="font-bold">
              {reasonText(r.reason)}
              {r.about && <span className="text-muted font-normal"> · {r.about}</span>}
            </p>
            {r.note && <p>“{r.note}”</p>}
            <p className="text-muted text-xs">
              {r.reporter.name ?? 'A user'}
              {r.reporter.canReport === false && ' (lost report option)'} · {dateTime(r.createdAt)}
            </p>
            {r.resolutionNote && <p className="text-muted text-xs">Outcome: {r.resolutionNote}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
