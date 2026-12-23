'use client';

import { type ReportTargetType } from '@adsapp/shared';
import { IconButton, cn } from '@adsapp/ui';
import { Ellipsis } from 'lucide-react';
import { Flag } from '@/components/solid-icons';
import { useEffect, useId, useRef, useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { ReportSheet } from '@/features/report/report-sheet';
import { sendReport, uploadReportPhoto } from '@/queries/account';

/**
 * The "⋯" menu at the top right of a feed card (offer or event): Report
 * (U-20a, U-33). Reporting needs login; the report sheet is mounted only
 * while it is open, so a long feed doesn't carry one hidden dialog per card.
 */
export function PostMenu({ target, what }: { target: { type: ReportTargetType; id: string }; what: 'offer' | 'event' }) {
  const { requireLogin } = useLoginGate();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const item = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // Close on a tap outside or Escape; focus the first item when it opens.
  useEffect(() => {
    if (!open) return;
    item.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative shrink-0">
      <IconButton
        label={`More options for this ${what}`}
        tone="plain"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <Ellipsis className="size-5" />
      </IconButton>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="rounded-card border-line bg-surface absolute top-full right-0 z-20 mt-1 min-w-44 border p-1 shadow-lg"
        >
          <button
            ref={item}
            type="button"
            role="menuitem"
            className={cn(
              'text-danger hover:bg-danger-soft focus-visible:bg-danger-soft flex min-h-11 w-full items-center gap-2.5 rounded-[9px] px-3 text-sm font-semibold focus-visible:outline-none',
            )}
            onClick={() => {
              setOpen(false);
              requireLogin(() => setReporting(true), `Log in to report this ${what}.`);
            }}
          >
            <Flag className="size-4" aria-hidden /> Report {what}
          </button>
        </div>
      )}
      {reporting && (
        <ReportSheet
          open
          onClose={() => setReporting(false)}
          target={{ ...target, name: `this ${what}` }}
          onSubmit={sendReport}
          uploadPhoto={uploadReportPhoto}
        />
      )}
    </div>
  );
}
