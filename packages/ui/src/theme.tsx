'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { cn } from './cn';
import { Segmented } from './navigation';
import { DARK_QUERY, THEME_CHANGE_EVENT as CHANGE, THEME_KEY as KEY } from './theme-script';

/** Light / dark theme: see theme-script.tsx for how the page applies it. */
export type ThemePreference = 'system' | 'light' | 'dark';

function readPreference(): ThemePreference {
  try {
    const p = localStorage.getItem(KEY);
    return p === 'light' || p === 'dark' ? p : 'system';
  } catch {
    return 'system';
  }
}

function applyTheme(preference: ThemePreference) {
  const dark = preference === 'dark' || (preference === 'system' && matchMedia(DARK_QUERY).matches);
  const html = document.documentElement;
  html.dataset.theme = dark ? 'dark' : 'light';
  html.style.colorScheme = dark ? 'dark' : 'light';
}

function subscribe(onChange: () => void) {
  addEventListener(CHANGE, onChange);
  addEventListener('storage', onChange);
  return () => {
    removeEventListener(CHANGE, onChange);
    removeEventListener('storage', onChange);
  };
}

export function useTheme(): { theme: ThemePreference; setTheme: (theme: ThemePreference) => void } {
  const theme = useSyncExternalStore(subscribe, readPreference, () => 'system' as const);
  return {
    theme,
    setTheme: (next) => {
      try {
        if (next === 'system') localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, next);
      } catch {
        // Private mode without storage: still switch for this page view.
      }
      applyTheme(next);
      dispatchEvent(new Event(CHANGE));
    },
  };
}

const OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const;

/**
 * "Appearance" control for settings screens. `compact` drops the icons and fills the width, for
 * narrow side menus.
 */
export function ThemeSetting({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  return (
    <Segmented
      label="Appearance"
      options={OPTIONS.map((o) => ({
        value: o.value,
        label: compact ? (
          o.label
        ) : (
          <>
            <o.icon className="mr-1.5 size-4" aria-hidden />
            {o.label}
          </>
        ),
      }))}
      value={theme}
      onChange={setTheme}
      size={compact ? 'sm' : 'md'}
      className={cn(compact && 'grid w-full grid-cols-3', className)}
    />
  );
}
