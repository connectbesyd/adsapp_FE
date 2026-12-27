'use client';

import { IMAGE_CONTENT_TYPES, SHOP_LIMITS } from '@adsapp/shared';
import { errorMessage } from '@adsapp/api';
import { cn, FieldError, FieldHint, FieldLabel, IconButton } from '@adsapp/ui';
import { Camera, Crop, ImagePlus, Loader2, Plus, X } from 'lucide-react';
import { type ReactNode, useId, useRef, useState } from 'react';
import { UnreadablePhoto } from '@/lib/photo-crop';
import { shrinkImage } from '@/lib/shrink-image';

export interface UploadedImage {
  key: string;
  /** Preview URL: the CDN url, or a local object URL right after upload. */
  url: string;
}

/**
 * Pick → shrink in the browser (big phone photos) → upload (pre-signed PUT
 * and confirm through `upload`) → keep the key. Type and size are checked here
 * for quick feedback with the shared limits; the server checks the picture on
 * confirm and the key again when the form is saved (MEDIA_INVALID).
 */
export function ImageField({
  value,
  onChange,
  upload,
  onPick,
  onEdit,
  label,
  hint,
  error,
  aspect = 'square',
  camera,
  labelHidden,
  placeholder,
  required,
  optional,
  cover,
  className,
}: {
  value: UploadedImage | null;
  onChange: (image: UploadedImage | null) => void;
  /** Gets an upload ticket, PUTs the file, confirms it and resolves with the key to save. */
  upload: (file: File, onProgress: (f: number) => void) => Promise<string>;
  /** Gets the picked file instead of `upload` (e.g. to crop it first); the caller sets the value. */
  onPick?: (file: File) => Promise<void>;
  /** Tapping the photo opens it again (e.g. to move it). */
  onEdit?: () => Promise<void>;
  label: string;
  hint?: string;
  error?: string;
  /** `fill`: as tall as its parent (a tile in a photo mosaic); the error then shows inside the tile. */
  aspect?: 'square' | 'portrait' | 'landscape' | 'wide' | 'banner' | 'fill';
  /** Open the camera directly on phones (shop-front photo, offer photo). */
  camera?: boolean;
  /** Keep the label for screen readers only (the tile shows its own badge). */
  labelHidden?: boolean;
  /** What the empty tile says, in place of "Add photo". */
  placeholder?: ReactNode;
  /** Red "Required" / grey "Optional" tag on the label (form kit). */
  required?: boolean;
  optional?: boolean;
  /** Dark "Cover" badge on a filled tile: the first photo is the cover. */
  cover?: boolean;
  className?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  async function pick(picked: File | undefined) {
    if (!picked) return;
    setLocalError(null);
    if (!(IMAGE_CONTENT_TYPES as readonly string[]).includes(picked.type)) {
      setLocalError('Use a JPG, PNG or WebP photo.');
      return;
    }
    if (onPick) {
      await run(() => onPick(picked));
      if (input.current) input.current.value = '';
      return;
    }
    setProgress(0);
    const file = await shrinkImage(picked);
    if (file.size > SHOP_LIMITS.MAX_UPLOAD_BYTES) {
      setProgress(null);
      setLocalError('This photo is over 10 MB. Pick a smaller one.');
      return;
    }
    try {
      const key = await upload(file, setProgress);
      onChange({ key, url: URL.createObjectURL(file) });
    } catch (e) {
      setLocalError(errorMessage(e));
    } finally {
      setProgress(null);
      if (input.current) input.current.value = '';
    }
  }

  /** Opening a photo can fail (not a real picture): say so under the field. */
  async function run(open: () => Promise<void>) {
    setLocalError(null);
    try {
      await open();
    } catch (e) {
      setLocalError(e instanceof UnreadablePhoto ? e.message : errorMessage(e));
    }
  }

  const shown = localError ?? error;
  const fill = aspect === 'fill';
  const ratio = fill ? 'min-h-0 flex-1' : RATIOS[aspect];

  // Roomy tiles say the file type and size before people pick (form kit); grid tiles keep it short.
  const roomy = !labelHidden && aspect !== 'portrait' && aspect !== 'landscape' && aspect !== 'fill';
  return (
    <div className={cn('flex flex-col gap-2', fill && 'relative h-full', className)}>
      <FieldLabel id={`${id}-label`} required={required} optional={optional} className={cn(labelHidden && 'sr-only')}>
        {label}
      </FieldLabel>
      <div
        className={cn(
          'relative w-full overflow-hidden rounded-field',
          value ? 'bg-subtle' : 'border-2 border-dashed border-primary/30 bg-primary-soft/50',
          ratio,
          shown && 'border-danger/60 bg-danger-soft/40',
        )}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview or CDN */}
            <img src={value.url} alt="" className="size-full object-cover" />
            {onEdit && (
              <button
                type="button"
                aria-label={`Move or reshape ${label.toLowerCase()}`}
                onClick={() => void run(onEdit)}
                className="focus-visible:ring-primary rounded-field absolute inset-0 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
              >
                <span className="absolute right-1.5 bottom-1.5 flex size-6 items-center justify-center rounded-full bg-black/55 text-white">
                  <Crop className="size-3.5" aria-hidden />
                </span>
              </button>
            )}
            {cover && (
              <span className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-ink/85 px-1.5 py-0.5 text-[11px] font-bold text-surface">
                Cover
              </span>
            )}
            <IconButton label={`Remove ${label.toLowerCase()}`} tone="grey" size="sm" className="absolute top-1.5 right-1.5 size-7 bg-black/55 text-white shadow after:absolute after:-inset-2 hover:bg-black/70 pointer-coarse:size-7" onClick={() => onChange(null)}>
              <X className="size-3.5" />
            </IconButton>
          </>
        ) : (
          <button
            type="button"
            aria-labelledby={`${id}-label`}
            onClick={() => input.current?.click()}
            disabled={progress !== null}
            className="flex size-full flex-col items-center justify-center gap-1.5 px-2 text-center text-primary-ink transition-colors hover:bg-primary-soft"
          >
            {progress !== null ? (
              <>
                <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
                <span className="text-sm">{progress < 1 ? `Uploading ${Math.round(progress * 100)}%` : 'Preparing photo…'}</span>
              </>
            ) : (
              <>
                {roomy ? (
                  <span aria-hidden className="flex size-11 items-center justify-center rounded-full bg-surface text-primary shadow-sm">
                    {camera ? <Camera className="size-5" /> : <ImagePlus className="size-5" />}
                  </span>
                ) : (
                  <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-surface text-primary shadow-sm">
                    <Plus className="size-5" />
                  </span>
                )}
                <span className="text-sm font-bold">{placeholder ?? (camera ? 'Take or choose a photo' : roomy ? 'Add photo' : 'Add')}</span>
                {roomy && <span className="text-xs font-medium text-muted">JPG, PNG or WebP, up to 10 MB</span>}
              </>
            )}
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={IMAGE_CONTENT_TYPES.join(',')}
        capture={camera ? 'environment' : undefined}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => void pick(e.target.files?.[0])}
      />
      {shown ? (
        <FieldError className={cn(fill && 'absolute inset-x-1.5 bottom-1.5 rounded-[6px] bg-danger-soft px-2 py-1')}>{shown}</FieldError>
      ) : (
        hint && <FieldHint>{hint}</FieldHint>
      )}
    </div>
  );
}

const RATIOS = {
  square: 'aspect-square',
  portrait: 'aspect-[4/5]',
  landscape: 'aspect-video',
  wide: 'aspect-[3/1]',
  banner: 'aspect-[8/3]',
} as const;

/**
 * Form kit "Photos" (owner's design, 21 Dec 2026): "Photos [Optional] · 2 of 4" over a row of
 * tiles: the photos (the first one marked "Cover", an × on each), one dashed "+ Add" tile, then
 * plain empty tiles for the places left. The line under it says what to pick ("First photo is
 * the cover. JPG or PNG."); an error takes its place.
 */
export function PhotoGrid({
  label,
  photos,
  onChange,
  max,
  upload,
  onPick,
  onEdit,
  aspect = 'square',
  required,
  optional,
  hint,
  error,
  cover = true,
  camera,
  className,
}: {
  label: string;
  photos: UploadedImage[];
  onChange: (update: (all: UploadedImage[]) => UploadedImage[]) => void;
  max: number;
  upload: (file: File, onProgress: (f: number) => void) => Promise<string>;
  /** Gets a picked file instead of `upload`; the caller adds the photo. */
  onPick?: (file: File) => Promise<void>;
  /** Tapping a photo opens it again. */
  onEdit?: (index: number) => Promise<void>;
  aspect?: 'square' | 'portrait' | 'landscape';
  required?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  /** The first photo is the cover. */
  cover?: boolean;
  camera?: boolean;
  className?: string;
}) {
  const id = useId();
  // Three 16:9 tiles across would be too flat to tap.
  const cols = aspect === 'landscape' ? 'grid-cols-2' : max <= 3 ? 'grid-cols-3' : 'grid-cols-4';
  const ratio = RATIOS[aspect];
  const empty = Math.max(0, max - photos.length - 1);
  const noun = label.toLowerCase();
  return (
    <div role="group" aria-labelledby={`${id}-label`} className={cn('flex min-w-0 flex-col gap-2', className)}>
      <FieldLabel
        id={`${id}-label`}
        required={required}
        optional={optional}
        aside={<span className="tabular-nums">{`${photos.length} of ${max}`}</span>}
      >
        {label}
      </FieldLabel>
      <div className={cn('grid gap-2', cols)}>
        {photos.map((p, i) => (
          <ImageField
            key={p.key}
            label={cover && i === 0 ? `Cover ${noun.replace(/s$/, '')}` : `${label.replace(/s$/, '')} ${i + 1}`}
            labelHidden
            cover={cover && i === 0}
            aspect={aspect}
            value={p}
            onChange={(v) => onChange((all) => (v ? all.map((x, j) => (j === i ? v : x)) : all.filter((_, j) => j !== i)))}
            upload={upload}
            onEdit={onEdit && (() => onEdit(i))}
          />
        ))}
        {photos.length < max && (
          <ImageField
            label={cover && photos.length === 0 ? `Add a cover ${noun.replace(/s$/, '')}` : `Add a ${noun.replace(/s$/, '')}`}
            labelHidden
            aspect={aspect}
            camera={camera}
            // Four across is too narrow on a phone for more than one word.
            placeholder={max > 3 ? 'Add' : cover && photos.length === 0 ? 'Add cover' : 'Add photo'}
            value={null}
            onChange={(v) => v && onChange((all) => (all.length < max ? [...all, v] : all))}
            upload={upload}
            onPick={onPick}
          />
        )}
        {Array.from({ length: empty }, (_, i) => (
          <span key={`empty-${i}`} aria-hidden className={cn('rounded-field border-line/70 bg-subtle/60 border', ratio)} />
        ))}
      </div>
      {error ? <FieldError>{error}</FieldError> : hint && <FieldHint>{hint}</FieldHint>}
    </div>
  );
}
