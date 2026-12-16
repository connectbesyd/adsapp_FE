'use client';

import { IMAGE_CONTENT_TYPES, SHOP_LIMITS } from '@adsapp/shared';
import { errorMessage } from '@adsapp/api';
import { cn, IconButton } from '@adsapp/ui';
import { Camera, ImagePlus, Loader2, X } from 'lucide-react';
import { type ReactNode, useId, useRef, useState } from 'react';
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
  label,
  hint,
  error,
  aspect = 'square',
  camera,
  labelHidden,
  placeholder,
  className,
}: {
  value: UploadedImage | null;
  onChange: (image: UploadedImage | null) => void;
  /** Gets an upload ticket, PUTs the file, confirms it and resolves with the key to save. */
  upload: (file: File, onProgress: (f: number) => void) => Promise<string>;
  label: string;
  hint?: string;
  error?: string;
  /** `fill`: as tall as its parent (a tile in a photo mosaic); the error then shows inside the tile. */
  aspect?: 'square' | 'portrait' | 'wide' | 'banner' | 'fill';
  /** Open the camera directly on phones (shop-front photo, offer photo). */
  camera?: boolean;
  /** Keep the label for screen readers only (the tile shows its own badge). */
  labelHidden?: boolean;
  /** What the empty tile says, in place of "Add photo". */
  placeholder?: ReactNode;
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

  const shown = localError ?? error;
  const fill = aspect === 'fill';
  const ratio = fill ? 'min-h-0 flex-1' : aspect === 'portrait' ? 'aspect-[4/5]' : aspect === 'wide' ? 'aspect-[3/1]' : aspect === 'banner' ? 'aspect-[8/3]' : 'aspect-square';

  return (
    <div className={cn('flex flex-col gap-1.5', fill && 'relative h-full', className)}>
      <span id={`${id}-label`} className={cn('text-sm font-medium', labelHidden && 'sr-only')}>
        {label}
      </span>
      <div className={cn('relative w-full overflow-hidden rounded-card border border-dashed border-line bg-subtle', ratio, shown && 'border-danger')}>
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview or CDN */}
            <img src={value.url} alt="" className="size-full object-cover" />
            <IconButton label={`Remove ${label.toLowerCase()}`} tone="grey" size="sm" className="absolute top-2 right-2 shadow" onClick={() => onChange(null)}>
              <X className="size-4" />
            </IconButton>
          </>
        ) : (
          <button
            type="button"
            aria-labelledby={`${id}-label`}
            onClick={() => input.current?.click()}
            disabled={progress !== null}
            className="flex size-full flex-col items-center justify-center gap-2 px-2 text-center text-muted transition-colors hover:bg-canvas-hover"
          >
            {progress !== null ? (
              <>
                <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
                <span className="text-sm">{progress < 1 ? `Uploading ${Math.round(progress * 100)}%` : 'Preparing photo…'}</span>
              </>
            ) : (
              <>
                {camera ? <Camera className="size-7" aria-hidden /> : <ImagePlus className="size-7" aria-hidden />}
                <span className="text-sm font-semibold">{placeholder ?? (camera ? 'Take or choose a photo' : 'Add photo')}</span>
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
        <p role="alert" className={cn('text-sm text-danger', fill && 'absolute inset-x-1.5 bottom-1.5 rounded-[6px] bg-danger-soft px-2 py-1 text-xs')}>
          {shown}
        </p>
      ) : (
        hint && <p className="text-sm text-muted">{hint}</p>
      )}
    </div>
  );
}
