'use client';

import { COUPON_DESIGNS, type CouponDesign } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { Check } from 'lucide-react';
import { COUPON_TEMPLATES, CouponArt } from './coupon-art';

/** The owner picks one of the 5 coupon templates (a radio group of thumbnails). */
export function CouponDesignPicker({
  value,
  onChange,
  discountLabel,
}: {
  value: CouponDesign;
  onChange: (d: CouponDesign) => void;
  /** Shown on each thumbnail, so the owner sees their own coupon. */
  discountLabel: string;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-bold text-ink">Coupon design</legend>
      <div className="relative -mx-1 flex gap-2.5 overflow-x-auto px-1 pt-1 pb-2">
        {COUPON_DESIGNS.map((d) => {
          const selected = d === value;
          return (
            <label key={d} className="flex shrink-0 cursor-pointer flex-col items-center gap-1.5">
              <input
                type="radio"
                name="couponDesign"
                value={d}
                checked={selected}
                onChange={() => onChange(d)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'peer-focus-visible:ring-primary/50 relative rounded-[10px] p-0.5 ring-2 ring-transparent transition',
                  selected && 'ring-primary',
                )}
              >
                <CouponArt
                  size="mini"
                  design={d}
                  discountLabel={discountLabel}
                  className="w-20 sm:w-24"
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
                {COUPON_TEMPLATES[d].name}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
