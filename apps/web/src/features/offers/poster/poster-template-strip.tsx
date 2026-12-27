'use client';

import type { PhotoShape } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { Palette } from 'lucide-react';
import { PosterCanvas } from './poster-canvas';
import {
  POSTER_TEMPLATES,
  type PosterDesign,
  type PosterTemplate,
  TEMPLATE_NAMES,
} from './poster-design';

/**
 * The 5 poster designs as thumbnails in the offer form, like the coupon
 * designs: each shows the owner's own offer text. Tapping one opens the
 * poster maker with that design picked.
 */
export function PosterTemplateStrip({
  design,
  shape,
  disabled,
  onPick,
}: {
  /** Text and colours the thumbnails show. */
  design: PosterDesign;
  /** The post's shape. */
  shape: PhotoShape;
  disabled?: boolean;
  onPick: (template: PosterTemplate) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="flex items-center gap-1.5 text-sm font-medium">
        <Palette className="text-primary size-4" aria-hidden />
        No photo? Design a poster
      </span>
      <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pt-1 pb-2">
        {POSTER_TEMPLATES.map((tpl) => (
          <button
            key={tpl}
            type="button"
            disabled={disabled}
            onClick={() => onPick(tpl)}
            aria-label={`Design a poster: ${TEMPLATE_NAMES[tpl]}`}
            className="group flex shrink-0 flex-col items-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span
              className={cn(
                'rounded-[10px] p-0.5 ring-2 ring-transparent transition',
                'group-hover:ring-primary/60 group-focus-visible:ring-primary group-disabled:ring-transparent',
              )}
            >
              <PosterCanvas
                design={{ ...design, template: tpl }}
                shape={shape}
                pixelWidth={shape === 'wide' ? 144 : 96}
                className={cn('rounded-[8px]', shape === 'wide' ? 'w-32 sm:w-36' : 'w-20 sm:w-24')}
              />
            </span>
            <span className="text-muted text-sm">{TEMPLATE_NAMES[tpl]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
