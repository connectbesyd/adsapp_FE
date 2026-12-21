'use client';

import { AlertCircle, Check, FileText, Upload, UploadCloud } from 'lucide-react';
import { type ReactNode, useId, useRef, useState } from 'react';
import { Button } from './button';
import { cn } from './cn';

/**
 * Form kit uploads: say the size and type before people pick a file. Drag a file on to the box
 * or tap "Choose file". The caller checks the file and shows a FileStatus under it.
 * Layout (21 Dec 2026 design): blue circle icon, title, note, then an outline "Choose file" button.
 */
export function Dropzone({
  accept,
  onFile,
  note,
  title = 'Drop a file here',
  buttonLabel = 'Choose file',
  disabled,
  invalid,
  className,
  'aria-describedby': describedBy,
}: {
  accept?: string;
  onFile: (file: File) => void;
  /** Size and type, e.g. "CSV, up to 2 MB". */
  note: ReactNode;
  title?: ReactNode;
  buttonLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  'aria-describedby'?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const noteId = useId();
  return (
    <div
      onDragOver={(e) => {
        if (disabled) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f && !disabled) onFile(f);
      }}
      className={cn(
        'flex flex-col items-center gap-2 rounded-[16px] border-2 border-dashed px-6 py-7 text-center transition-colors',
        over ? 'border-primary bg-primary-soft' : invalid ? 'border-danger/50 bg-danger-soft/40' : 'border-primary/30 bg-primary-soft/50',
        disabled && 'opacity-60',
        className,
      )}
    >
      <span aria-hidden className="flex size-14 items-center justify-center rounded-full bg-primary text-white shadow-sm">
        <UploadCloud className="size-6" />
      </span>
      <p className="mt-2 text-base font-bold text-ink">{title}</p>
      <p id={noteId} className="text-sm text-muted">
        {note}
      </p>
      <Button
        variant="outline"
        className="mt-2 text-primary-ink"
        leftIcon={<Upload className="size-4" />}
        disabled={disabled}
        onClick={() => input.current?.click()}
        aria-describedby={[noteId, describedBy].filter(Boolean).join(' ')}
      >
        {buttonLabel}
      </Button>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}

/** One file's state: uploading (with %), ready ("4 items ready · Change") or failed ("Try again"). */
export function FileStatus({
  name,
  state,
  progress,
  detail,
  action,
  className,
}: {
  name: string;
  state: 'progress' | 'done' | 'error';
  /** 0–1, for `progress`. */
  progress?: number;
  /** One line under the name: "4 items ready", "Only CSV files work here". */
  detail?: ReactNode;
  /** "Change" / "Try again". */
  action?: ReactNode;
  className?: string;
}) {
  const pct = Math.round(Math.max(0, Math.min(1, progress ?? 0)) * 100);
  return (
    <div
      role={state === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-center gap-3 rounded-field border px-4 py-3',
        state === 'done' ? 'border-success/30 bg-success-soft' : state === 'error' ? 'border-danger/30 bg-danger-soft' : 'border-line bg-surface',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-[10px]',
          state === 'done' ? 'bg-surface/70 text-success' : state === 'error' ? 'bg-surface/70 text-danger' : 'bg-primary-soft text-primary-ink',
        )}
      >
        {state === 'done' ? <Check className="size-5" /> : state === 'error' ? <AlertCircle className="size-5" /> : <FileText className="size-5" />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-sm font-bold text-ink">{name}</p>
          {state === 'progress' && <span className="text-xs font-semibold text-muted tabular-nums">{pct}%</span>}
        </div>
        {state === 'progress' ? (
          <div className="h-1.5 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${name}`}>
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
          </div>
        ) : (
          detail && <p className={cn('text-xs font-medium', state === 'done' ? 'text-success' : 'text-danger')}>{detail}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
