'use client';

import { errorMessage } from '@adsapp/api';
import { PHOTO_SHAPE_RATIO, PHOTO_SHAPES, type PhotoShape } from '@adsapp/shared';
import { Avatar, Badge, Button, cn, FieldError, Notice, Sheet } from '@adsapp/ui';
import { Bookmark, Heart, Send, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import {
  type Crop,
  clampCrop,
  maxZoom,
  moveCrop,
  type PhotoSize,
  tooSmall,
  UnreadablePhoto,
} from '@/lib/photo-crop';
import { CropFrame } from './crop-frame';
import { isFixed, type PostPhoto } from './post-photo';

/** What each shape is called, and what suits it (owner, 27 Dec 2026). */
export const SHAPES: Record<
  PhotoShape,
  /** `best` has no-break spaces, so the size stays on one line. */
  { name: string; ratio: string; best: string; goodFor: string }
> = {
  tall: {
    name: 'Tall',
    ratio: '4:5',
    best: '1080\u00a0×\u00a01350',
    goodFor: 'posters, food and clothes',
  },
  square: {
    name: 'Square',
    ratio: '1:1',
    best: '1080\u00a0×\u00a01080',
    goodFor: 'product and Instagram photos',
  },
  wide: {
    name: 'Wide',
    ratio: '16:9',
    best: '1920\u00a0×\u00a01080',
    goodFor: 'shop fronts and event banners',
  },
};

/** The post's own words around the photo in the preview. */
export interface PostPreview {
  name: string;
  /** e.g. "20% off". */
  badge?: string;
  title: string;
}

/**
 * Pick the photo's shape and move it, inside the post as the feed will show it (27 Dec 2026).
 * The shape belongs to the whole post, so changing it changes the other photos too.
 */
export function CropSheet({
  url,
  size,
  crop: startCrop,
  shape: startShape,
  draw,
  post,
  others,
  onSave,
  onClose,
}: {
  url: string;
  /** Null: this photo can't be moved, only its shape can change. */
  size: PhotoSize | null;
  crop: Crop;
  shape: PhotoShape;
  /** A designed poster: drawn again in the shape that is picked. */
  draw?: PostPhoto['draw'];
  post: PostPreview;
  /** The post's other photos. */
  others: PostPhoto[];
  onSave: (shape: PhotoShape, crop: Crop) => Promise<void>;
  onClose: () => void;
}) {
  const [shape, setShape] = useState(startShape);
  const [rawCrop, setCrop] = useState(startCrop);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const crop = size ? clampCrop(size, shape, rawCrop) : rawCrop;
  const small = !!size && tooSmall(size, shape);
  const zoomTo = size ? maxZoom(size, shape) : 1;
  const poster = useDrawn(draw, shape, startShape);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await onSave(shape, crop);
    } catch (e) {
      setError(e instanceof UnreadablePhoto ? e.message : errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      dismissible={!busy}
      size="lg"
      title="Your photo in the feed"
      description={size ? 'Pick a shape, then drag the photo.' : 'Pick the shape customers see.'}
      footer={
        <>
          <Button variant="outline" size="lg" className="flex-1" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="lg"
            className="flex-[2]"
            loading={busy}
            disabled={small}
            onClick={() => void save()}
          >
            Use photo
          </Button>
        </>
      }
    >
      {/* The sheet sits inside the post's <form>: Enter here must not save the post. */}
      <div
        className="grid gap-3 sm:grid-cols-[300px_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-6 sm:gap-y-4"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
        }}
      >
        <div className="flex min-w-0 flex-col gap-2 sm:col-start-2">
          <ShapePicker value={shape} onChange={setShape} disabled={busy} />
          <p className="text-muted text-sm" aria-live="polite">
            Good for {SHAPES[shape].goodFor}. Best: {SHAPES[shape].best}.
          </p>
        </div>

        <div className="sm:col-start-1 sm:row-span-2 sm:row-start-1">
          <FeedPost post={post}>
            <CropFrame
              url={poster ?? url}
              size={size}
              shape={shape}
              crop={crop}
              onMove={(dx, dy, zoomBy) => {
                if (size && !busy) setCrop((c) => moveCrop(size, shape, c, dx, dy, zoomBy));
              }}
            />
          </FeedPost>
        </div>

        <div className="flex min-w-0 flex-col gap-3 sm:col-start-2">
          {size && zoomTo > 1.01 && (
            <label className="flex items-center gap-3">
              <ZoomOut className="text-muted size-5 shrink-0" aria-hidden />
              <input
                type="range"
                aria-label="Zoom"
                min={1}
                max={zoomTo}
                step={0.01}
                value={crop.zoom}
                disabled={busy}
                onChange={(e) => setCrop({ ...crop, zoom: Number(e.target.value) })}
                className="accent-primary h-11 min-w-0 flex-1 cursor-pointer"
              />
              <ZoomIn className="text-muted size-5 shrink-0" aria-hidden />
            </label>
          )}
          {!size && (
            <p className="text-muted text-sm">
              {draw
                ? 'Your poster is drawn again in the shape you pick, so no text is cut off.'
                : "This photo can't be moved any more: another shape trims it from the middle. To move it, remove it and add it again."}
            </p>
          )}
          {small && (
            <Notice tone="warning" title={`This photo is too small for ${SHAPES[shape].name}`}>
              Pick another shape, or use a bigger photo.
            </Notice>
          )}
          {others.length > 0 && (
            <p className="text-muted text-sm">
              {shape === startShape
                ? 'All photos in a post have the same shape.'
                : `Your other ${others.length === 1 ? 'photo changes' : 'photos change'} to ${SHAPES[shape].name} too.`}
              {shape !== startShape &&
                others.some(isFixed) &&
                ' Photos you saved earlier are trimmed from the middle; add them again to place them.'}
            </p>
          )}
          {error && <FieldError>{error}</FieldError>}
        </div>
      </div>
    </Sheet>
  );
}

/** The poster drawn in the picked shape; null while it is still in the shape it was added in. */
function useDrawn(draw: PostPhoto['draw'], shape: PhotoShape, startShape: PhotoShape) {
  const [drawn, setDrawn] = useState<{ shape: PhotoShape; url: string } | null>(null);
  useEffect(() => {
    if (!draw || shape === startShape) return;
    let url: string | null = null;
    let alive = true;
    draw(shape).then(
      (file) => {
        if (!alive) return;
        url = URL.createObjectURL(file);
        setDrawn({ shape, url });
      },
      () => {}, // the preview stays as it was; "Use photo" draws it again and says what failed
    );
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [draw, shape, startShape]);
  return drawn?.shape === shape && shape !== startShape ? drawn.url : null;
}

function ShapePicker({
  value,
  onChange,
  disabled,
}: {
  value: PhotoShape;
  onChange: (shape: PhotoShape) => void;
  disabled: boolean;
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label="Photo shape" className="grid grid-cols-3 gap-2">
      {PHOTO_SHAPES.map((s) => {
        const checked = s === value;
        return (
          <label
            key={s}
            className={cn(
              'rounded-field has-focus-visible:ring-primary/40 flex min-h-14 cursor-pointer items-center justify-center gap-2 border px-2 py-2 transition-colors has-focus-visible:ring-2',
              checked
                ? 'border-primary bg-primary-soft text-primary-ink'
                : 'border-field bg-surface hover:bg-subtle',
              disabled && 'cursor-not-allowed opacity-50',
            )}
          >
            <input
              type="radio"
              name={name}
              checked={checked}
              disabled={disabled}
              onChange={() => onChange(s)}
              className="sr-only"
            />
            {/* The shape itself, drawn small. */}
            <span aria-hidden className="flex size-6 shrink-0 items-center justify-center">
              <span
                className={cn(
                  'rounded-[3px] border-2 border-current',
                  s === 'wide' ? 'w-full' : 'h-full',
                )}
                style={{ aspectRatio: PHOTO_SHAPE_RATIO[s] }}
              />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-bold">{SHAPES[s].name}</span>
              <span className={cn('text-xs', !checked && 'text-muted')}>{SHAPES[s].ratio}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

/**
 * The post around the photo, as on a phone's feed (offer-card.tsx), smaller. Its width follows
 * the screen's height, so the tallest shape still fits above the buttons.
 */
function FeedPost({ post, children }: { post: PostPreview; children: React.ReactNode }) {
  return (
    <div className="rounded-card border-line bg-surface mx-auto flex w-[min(100%,30dvh)] min-w-[200px] flex-col gap-2 overflow-hidden border py-2 shadow-sm sm:w-full">
      <div className="flex items-center gap-2 px-3">
        <Avatar name={post.name} size="xs" />
        <span className="line-clamp-1 text-sm font-semibold break-words">{post.name}</span>
      </div>
      <div className="flex min-w-0 items-center gap-2 px-3">
        {post.badge && <Badge tone="solid">{post.badge}</Badge>}
        <span className="text-ink min-w-0 truncate text-sm">{post.title}</span>
      </div>
      {children}
      <div aria-hidden className="text-ink flex items-center gap-4 px-3 pt-0.5">
        <Heart className="size-5" />
        <Bookmark className="size-5" />
        <Send className="size-5" />
      </div>
    </div>
  );
}
