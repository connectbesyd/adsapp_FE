'use client';

import { errorMessage } from '@adsapp/api';
import type { PhotoShape } from '@adsapp/shared';
import { Button, cn, Field, FieldError, Input, Sheet } from '@adsapp/ui';
import { Check, TypeIcon } from 'lucide-react';
import { useState } from 'react';
import type { PostPhoto, UploadPhoto } from '@/components/post-photos/post-photo';
import { PosterCanvas } from './poster-canvas';
import {
  POSTER_TEMPLATES,
  POSTER_TEXT_LIMITS,
  POSTER_THEME_IDS,
  POSTER_THEMES,
  type PosterDesign,
  TEMPLATE_NAMES,
} from './poster-design';
import { renderPosterFile } from './poster-render';

const TEXT_FIELDS = [
  { key: 'top', label: 'Top line', placeholder: 'Festive sale' },
  { key: 'big', label: 'Big text', placeholder: '50% OFF', required: true },
  { key: 'details', label: 'Details', placeholder: "On all men's wear till Sunday" },
  { key: 'footer', label: 'Bottom line', placeholder: 'Your shop name' },
] as const;

/**
 * Make an offer photo without a camera: pick a template and colours, type
 * the text, see it live. "Add poster" draws the full-size image in the post's
 * shape and uploads it like any offer photo (`upload`), so the server checks it the same way.
 */
export function PosterMaker({
  initial,
  shape,
  upload,
  onAdded,
  onClose,
}: {
  initial: PosterDesign;
  /** The post's shape. */
  shape: PhotoShape;
  upload: UploadPhoto;
  onAdded: (poster: PostPhoto, design: PosterDesign) => void;
  onClose: () => void;
}) {
  const [design, setDesign] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bigError, setBigError] = useState<string | null>(null);
  const set = (patch: Partial<PosterDesign>) => setDesign((d) => ({ ...d, ...patch }));

  async function add() {
    if (!design.big.trim()) return setBigError('Type the big text, e.g. 50% OFF.');
    setBusy(true);
    setError(null);
    try {
      const draw = (s: PhotoShape) => renderPosterFile(design, s);
      const file = await draw(shape);
      const key = await upload(file, () => {});
      onAdded({ key, url: URL.createObjectURL(file), draw }, design);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const theme = POSTER_THEMES[design.theme];
  return (
    <Sheet
      open
      onClose={onClose}
      dismissible={!busy}
      size="lg"
      title="Design a poster"
      description="No photo? Pick a design and colours, then type your offer."
      footer={
        <>
          <Button variant="outline" size="lg" className="flex-1" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" className="flex-[2]" loading={busy} onClick={() => void add()}>
            Add poster
          </Button>
        </>
      }
    >
      {/* The sheet sits inside the offer <form>: Enter here must not save the offer. */}
      <div
        className="grid gap-5 sm:grid-cols-[240px_minmax(0,1fr)]"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
        }}
      >
        <div className="bg-surface sticky top-0 z-10 -mx-1 flex flex-col items-center gap-2 px-1 pb-2 sm:static sm:items-stretch">
          <PosterCanvas
            design={design}
            shape={shape}
            pixelWidth={shape === 'wide' ? 480 : 360}
            label={`Poster preview: ${[design.top, design.big, design.details, design.footer].filter(Boolean).join(', ')}`}
            className={cn(
              'rounded-card shadow-sm sm:w-full',
              shape === 'wide' ? 'w-[270px]' : 'w-[150px]',
            )}
          />
          <span className="text-muted hidden text-sm sm:block">
            This is the photo customers see in the feed.
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <fieldset className="flex min-w-0 flex-col">
            <legend className="text-ink mb-2 text-sm font-bold">Design</legend>
            <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pt-1 pb-2">
              {POSTER_TEMPLATES.map((tpl) => {
                const selected = tpl === design.template;
                return (
                  <label
                    key={tpl}
                    className="flex shrink-0 cursor-pointer flex-col items-center gap-1.5"
                  >
                    <input
                      type="radio"
                      name="posterTemplate"
                      value={tpl}
                      checked={selected}
                      onChange={() => set({ template: tpl })}
                      className="peer sr-only"
                    />
                    <span
                      className={cn(
                        'peer-focus-visible:ring-primary/50 relative rounded-[10px] p-0.5 ring-2 ring-transparent transition',
                        selected && 'ring-primary',
                      )}
                    >
                      <PosterCanvas
                        design={{ ...design, template: tpl }}
                        shape={shape}
                        pixelWidth={shape === 'wide' ? 144 : 96}
                        className={cn(
                          'rounded-[8px]',
                          shape === 'wide' ? 'w-32 sm:w-36' : 'w-20 sm:w-24',
                        )}
                      />
                      {selected && (
                        <span className="bg-primary absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full text-white">
                          <Check className="size-3.5" aria-hidden />
                        </span>
                      )}
                    </span>
                    <span
                      className={cn(
                        'text-sm',
                        selected ? 'text-primary-ink font-semibold' : 'text-muted',
                      )}
                    >
                      {TEMPLATE_NAMES[tpl]}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="flex min-w-0 flex-col">
            <legend className="text-ink mb-2 text-sm font-bold">
              Colours: <span className="text-muted font-normal">{theme.name}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {POSTER_THEME_IDS.map((id) => {
                const t = POSTER_THEMES[id];
                const selected = id === design.theme;
                return (
                  <label key={id} title={t.name} className="cursor-pointer">
                    <input
                      type="radio"
                      name="posterTheme"
                      value={id}
                      checked={selected}
                      onChange={() => set({ theme: id })}
                      className="peer sr-only"
                    />
                    <span className="sr-only">{t.name}</span>
                    <span
                      aria-hidden
                      className={cn(
                        'peer-focus-visible:ring-primary/50 ring-offset-surface relative flex size-11 items-center justify-center rounded-full ring-2 ring-transparent ring-offset-2 transition',
                        selected && 'ring-primary',
                      )}
                      style={{ backgroundImage: `linear-gradient(135deg, ${t.a}, ${t.b})` }}
                    >
                      <span className="size-3.5 rounded-full" style={{ background: t.accent }} />
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            {TEXT_FIELDS.map((f) => (
              <Field
                key={f.key}
                label={f.label}
                required={'required' in f}
                error={f.key === 'big' ? (bigError ?? undefined) : undefined}
                className={f.key === 'details' ? 'sm:col-span-2' : undefined}
              >
                {(p) => (
                  <Input
                    icon={<TypeIcon />}
                    {...p}
                    value={design[f.key]}
                    maxLength={POSTER_TEXT_LIMITS[f.key]}
                    placeholder={f.placeholder}
                    onChange={(e) => {
                      set({ [f.key]: e.target.value });
                      if (f.key === 'big') setBigError(null);
                    }}
                  />
                )}
              </Field>
            ))}
          </div>
          <p className="text-muted text-sm">
            Text shrinks to fit. Malayalam works too. Leave a line empty to hide it.
          </p>

          {error && <FieldError>{error}</FieldError>}
        </div>
      </div>
    </Sheet>
  );
}
