'use client';

import { ORDER_LIMITS } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { Minus, Plus, Trash2 } from 'lucide-react';

/** A tiny tap on phones that can, so adding feels like it took. */
export function buzz() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(10);
}

/**
 * − count +. `cart` (on an item's card) takes the Add button's place, and − at 1 is a bin that
 * takes the item out (owner, 20 Dec 2026). `pick` (in the item sheet) chooses how many to add,
 * so it stops at 1.
 */
export function Stepper({
  name,
  quantity,
  onChange,
  kind = 'cart',
  max = ORDER_LIMITS.MAX_QUANTITY,
}: {
  name: string;
  quantity: number;
  onChange: (q: number) => void;
  kind?: 'cart' | 'pick';
  max?: number;
}) {
  const cart = kind === 'cart';
  const last = cart && quantity <= 1;
  const btn = cn(
    'flex items-center justify-center transition-[background-color,transform] duration-150 enabled:active:scale-90 disabled:opacity-40 motion-reduce:enabled:active:scale-100',
    cart
      ? 'pointer-fine:hover:bg-white/15 h-9 w-8 rounded-[10px] pointer-coarse:h-11 pointer-coarse:w-9'
      : 'pointer-fine:hover:bg-primary-soft text-primary-ink h-12 w-11 rounded-[12px]',
  );
  const set = (q: number) => {
    onChange(q);
    buzz();
  };
  return (
    <div
      role="group"
      aria-label={cart ? `${name} in cart` : `How many ${name}`}
      className={cn(
        'flex shrink-0 items-center justify-between',
        cart
          ? // The touch size is 8 px taller than Add: the margin keeps the row from jumping.
            'bg-primary ml-auto min-w-20 animate-[reveal-pop_320ms_cubic-bezier(0.2,1.4,0.4,1)] rounded-[10px] text-white motion-reduce:animate-none pointer-coarse:-my-1'
          : 'border-primary/40 rounded-control h-[50px] border',
      )}
    >
      <button
        type="button"
        className={btn}
        disabled={!cart && quantity <= 1}
        aria-label={last ? `Remove ${name} from cart` : `One less ${name}`}
        onClick={() => set(quantity - 1)}
      >
        {last ? (
          <Trash2 className="size-4" aria-hidden />
        ) : (
          <Minus className="size-4" strokeWidth={2.5} aria-hidden />
        )}
      </button>
      <span className="min-w-5 text-center text-sm font-bold tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={btn}
        aria-label={`One more ${name}`}
        disabled={quantity >= max}
        onClick={() => set(quantity + 1)}
      >
        <Plus className="size-4" strokeWidth={2.5} aria-hidden />
      </button>
    </div>
  );
}
