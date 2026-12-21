'use client';

import { CREATOR_LIMITS, IMAGE_CONTENT_TYPES } from '@adsapp/shared';
import { errorMessage } from '@adsapp/api';
import { cn, FieldError, FieldLabel, Spinner } from '@adsapp/ui';
import { Plus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { shrinkImage } from '@/lib/shrink-image';

export interface Shot {
  id: string;
  /** Local preview only: the uploaded file is private and has no public link. */
  preview: string;
  key: string | null;
  progress: number;
  error: string | null;
}

/**
 * 1–3 YouTube Studio screenshots (CR-01). Each one is a private pre-signed
 * PUT: only managers see it, through short signed links. The server checks
 * every key belongs to this user and was uploaded.
 */
export function ScreenshotPicker({
  shots,
  onChange,
  upload,
  error,
}: {
  shots: Shot[];
  onChange: (update: (all: Shot[]) => Shot[]) => void;
  upload: (file: File, onProgress: (f: number) => void) => Promise<string>;
  error?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const room = CREATOR_LIMITS.SCREENSHOTS_MAX - shots.length;

  // Free the local previews when the form goes away.
  const previews = useRef(shots);
  useEffect(() => {
    previews.current = shots;
  }, [shots]);
  useEffect(() => () => previews.current.forEach((s) => URL.revokeObjectURL(s.preview)), []);

  const patch = (id: string, p: Partial<Shot>) =>
    onChange((all) => all.map((s) => (s.id === id ? { ...s, ...p } : s)));

  const add = async (files: FileList | null) => {
    const picked = Array.from(files ?? []).slice(0, room);
    if (!picked.length) return;
    setBusy(true);
    const added = picked.map((file) => ({
      file,
      shot: {
        id: crypto.randomUUID(),
        preview: URL.createObjectURL(file),
        key: null,
        progress: 0,
        error: null,
      } satisfies Shot,
    }));
    onChange((all) => [...all, ...added.map((a) => a.shot)]);
    await Promise.all(
      added.map(async ({ shot: { id }, file }) => {
        try {
          const small = await shrinkImage(file);
          const key = await upload(small, (progress) => patch(id, { progress }));
          patch(id, { key, progress: 1 });
        } catch (e) {
          patch(id, { error: errorMessage(e) });
        }
      }),
    );
    setBusy(false);
  };

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 w-full">
        <FieldLabel required aside={`${shots.length} of ${CREATOR_LIMITS.SCREENSHOTS_MAX}`}>
          YouTube Studio screenshots
        </FieldLabel>
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {shots.map((s, i) => (
          <div
            key={s.id}
            className="bg-subtle relative aspect-[3/4] overflow-hidden rounded-field"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a local blob preview, never a remote image */}
            <img src={s.preview} alt={`Screenshot ${i + 1}`} className="size-full object-cover" />
            {!s.key && !s.error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/40 text-sm font-semibold text-white">
                <Spinner className="text-white" label="Uploading" />
                {Math.round(s.progress * 100)}%
              </div>
            )}
            {s.error && (
              <p className="bg-danger-strong absolute inset-x-0 bottom-0 p-1.5 text-xs text-white">
                {s.error}
              </p>
            )}
            <button
              type="button"
              aria-label={`Remove screenshot ${i + 1}`}
              onClick={() => {
                URL.revokeObjectURL(s.preview);
                onChange((all) => all.filter((x) => x.id !== s.id));
              }}
              className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full bg-black/55 text-white shadow after:absolute after:-inset-2 hover:bg-black/70"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        ))}
        {room > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className={cn(
              'border-primary/30 bg-primary-soft/50 text-primary-ink hover:bg-primary-soft flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-field border-2 border-dashed text-sm font-bold',
              error && 'border-danger/60 bg-danger-soft/40 text-danger',
            )}
          >
            <Plus className="size-5" aria-hidden />
            Add
          </button>
        )}
        {Array.from({ length: Math.max(0, room - 1) }, (_, i) => (
          <span key={`empty-${i}`} aria-hidden className="rounded-field border-line/70 bg-subtle/60 aspect-[3/4] border" />
        ))}
      </div>
      <input
        ref={input}
        type="file"
        accept={IMAGE_CONTENT_TYPES.join(',')}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          void add(e.target.files);
          e.target.value = '';
        }}
      />
      {error ? (
        <FieldError>{error}</FieldError>
      ) : (
        <p className="text-muted text-xs font-medium">
          Show your subscriber count and channel analytics. JPG, PNG or WebP. Only the Adsapp team sees these.
        </p>
      )}
    </fieldset>
  );
}
