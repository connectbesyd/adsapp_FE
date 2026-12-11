'use client';

import { CREATOR_LIMITS, IMAGE_CONTENT_TYPES } from '@adsapp/shared';
import { errorMessage } from '@adsapp/api';
import { cn, Spinner } from '@adsapp/ui';
import { ImagePlus, X } from 'lucide-react';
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
      <legend className="text-sm font-medium">
        YouTube Studio screenshots ({shots.length} of {CREATOR_LIMITS.SCREENSHOTS_MAX}){' '}
        <span className="text-danger">*</span>
      </legend>
      <p className="text-muted text-sm">
        Show your subscriber count and channel analytics. Only the Adsapp team sees these.
      </p>
      <div className="grid grid-cols-3 gap-2">
        {shots.map((s, i) => (
          <div
            key={s.id}
            className="bg-subtle border-line relative aspect-[3/4] overflow-hidden rounded-[10px] border"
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
              className="absolute top-1 right-1 flex size-9 pointer-coarse:size-11 items-center justify-center rounded-full bg-black/60 text-white"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}
        {room > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className={cn(
              'border-line text-muted hover:bg-subtle flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed text-sm font-semibold',
              error && 'border-danger text-danger',
            )}
          >
            <ImagePlus className="size-6" aria-hidden />
            Add
          </button>
        )}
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
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </fieldset>
  );
}
