'use client';

import { RADII_KM } from '@adsapp/shared';
import { Search } from 'lucide-react';
import { locationStore, type Radius } from '@/lib/location';

/** The next distance people can browse, or undefined at the largest. */
export const nextRadius = (km: Radius) => RADII_KM.find((r) => r > km) as Radius | undefined;

/** "Only 2 shops nearby · Search up to 10 km to see more · Show": widens the browse distance. */
export function WidenRadius({ title, to }: { title: string; to: Radius }) {
  return (
    // A card around the button, so it runs edge to edge on phones like the other cards.
    <div className="bg-surface rounded-card overflow-hidden">
      <button
        type="button"
        onClick={() => locationStore.setRadius(to)}
        className="hover:bg-subtle flex w-full items-center gap-3 px-4 py-3.5 text-left sm:px-5"
      >
        <span className="bg-primary-soft text-primary-ink flex size-10 shrink-0 items-center justify-center rounded-full">
          <Search className="size-[18px]" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-ink text-[15px] font-semibold">{title}</span>
          <span className="text-muted text-[13px]">Search up to {to} km to see more</span>
        </span>
        <span className="text-primary-ink text-[15px] font-semibold">Show</span>
      </button>
    </div>
  );
}
