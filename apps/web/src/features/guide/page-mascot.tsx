'use client';

import { cn } from '@adsapp/ui';
import { type ReactNode } from 'react';
import { Mascot } from '@/components/mascot';
import { useGuide } from './guide-store';

/**
 * The mascot on a friendly empty screen (brand guidelines p. 18). It is never on the screen twice, so
 * while the guide is open it steps aside: `instead` stands in the same space, and nothing moves.
 */
export function PageMascot({ instead }: { instead?: ReactNode }) {
  const away = useGuide().phase !== 'off';
  return (
    <span className="relative flex h-44 items-center justify-center">
      <Mascot className={cn('h-full', away && 'invisible')} />
      {away && instead && (
        <span className="absolute inset-0 flex items-center justify-center">{instead}</span>
      )}
    </span>
  );
}
