'use client';

import { cn } from '@adsapp/ui';
import { usePathname, useRouter } from 'next/navigation';
import { MASCOT_HEAD } from '@/components/mascot';
import { LifeBuoy } from '@/components/solid-icons';
import { guideStore } from './guide-store';

/** The last row of the side menu: the mascot's guide again, any time. */
export function ShowMeAround({ compact, onPick }: { compact?: boolean; onPick?: () => void }) {
  const router = useRouter();
  const home = usePathname() === '/';
  return (
    <button
      type="button"
      title={compact ? 'Show me around' : undefined}
      // Its face is here by the time the guide opens.
      onPointerEnter={() => {
        new Image().src = MASCOT_HEAD;
      }}
      onClick={() => {
        onPick?.();
        if (!home) router.push('/');
        guideStore.start();
      }}
      className={cn(
        'rounded-control text-ink hover:bg-subtle flex min-h-12 items-center gap-3.5 px-3.5 text-left text-sm font-medium transition-colors',
        compact && 'justify-center px-0',
      )}
    >
      <LifeBuoy className="size-5 shrink-0" />
      <span className={compact ? 'sr-only' : 'flex-1'}>Show me around</span>
    </button>
  );
}
