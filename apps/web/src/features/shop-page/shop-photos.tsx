'use client';

import { imageSrcSet, type Media } from '@adsapp/shared';
import { Img } from '@adsapp/ui';
import { useState } from 'react';
import { PhotoViewer } from '@/components/photo-viewer';
import { columnImageSizes } from '@/lib/image-sizes';

/** Two across on phones, three from `sm` (8 px gaps). */
const GALLERY_SIZES = columnImageSizes({ base: [2, 8], sm: [3, 8] });

/** The shop's photos in its About tab; tapping one opens it full screen (owner, 30 Dec 2026). */
export function ShopPhotos({ photos, shopName }: { photos: Media[]; shopName: string }) {
  /** The photo the viewer opens at; null = closed. */
  const [viewing, setViewing] = useState<number | null>(null);
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {photos.map((ph, i) => (
          <button
            key={ph.key}
            type="button"
            aria-label={`Open photo ${i + 1} of ${photos.length}`}
            onClick={() => setViewing(i)}
            className="group block cursor-pointer overflow-hidden rounded-[8px]"
          >
            <Img
              src={ph.url}
              srcSet={imageSrcSet(ph)}
              sizes={GALLERY_SIZES}
              alt=""
              className="aspect-[4/3] w-full object-cover transition-opacity group-hover:opacity-90"
              loading="lazy"
            />
          </button>
        ))}
      </div>
      {viewing !== null && (
        <PhotoViewer
          photos={photos}
          start={viewing}
          alt={`Photos of ${shopName}`}
          onClose={() => setViewing(null)}
        />
      )}
    </>
  );
}
