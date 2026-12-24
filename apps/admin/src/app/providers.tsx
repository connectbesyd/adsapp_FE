'use client';

import { useTheme } from '@adsapp/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { adminApi } from '@/lib/api';
import { makeQueryClient } from '@/lib/query';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  const { theme } = useTheme();
  useEffect(() => {
    void adminApi.session.restore();
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="bottom-center"
        closeButton
        theme={theme}
        toastOptions={{
          // Form kit: a dark toast at the bottom, 4 seconds, with Undo when it can (dark mode flips it light).
          duration: 4000,
          classNames: {
            toast: 'rounded-field! font-sans! shadow-pop!',
            title: 'font-semibold!',
            success: '[&_[data-icon]]:text-[#4ade80] dark:[&_[data-icon]]:text-success',
            error: '[&_[data-icon]]:text-[#ff8a80] dark:[&_[data-icon]]:text-danger',
            warning: '[&_[data-icon]]:text-[#fbbf24] dark:[&_[data-icon]]:text-warning',
            actionButton: 'bg-transparent! font-bold! text-[#9db2ff]! dark:text-primary-ink!',
          },
        }}
        style={{ '--normal-bg': 'var(--color-ink)', '--normal-text': 'var(--color-surface)', '--normal-border': 'transparent' } as CSSProperties}
      />
    </QueryClientProvider>
  );
}
