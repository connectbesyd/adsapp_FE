'use client';

import { cn } from '@adsapp/ui';
import { Volume2, VolumeX } from 'lucide-react';
import { setSoundOn, useSoundOn } from './scratch-sound';

/** Mute / unmute the scratch sounds; a 44 px target with a small glass chip inside. */
export function SoundToggle({ light, className }: { light: boolean; className?: string }) {
  const on = useSoundOn();
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Scratch sounds"
      title={on ? 'Sound on' : 'Sound off'}
      onClick={() => setSoundOn(!on)}
      className={cn('group flex size-11 items-center justify-center', className)}
    >
      <span
        className={cn(
          'flex size-8 items-center justify-center rounded-full backdrop-blur-sm transition group-focus-visible:ring-2 group-active:scale-90',
          light
            ? 'bg-white/20 text-white ring-white/70 group-hover:bg-white/30'
            : 'bg-black/10 text-[#2b2113] ring-black/40 group-hover:bg-black/20',
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
    </button>
  );
}
