'use client';

import { useTheme } from '@adsapp/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { CaptchaHost } from '@/components/captcha-host';
import { NativeAppBridge } from '@/components/native-app-bridge';
import { LoginGateProvider } from '@/features/auth/login-gate';
import { ScratchHost } from '@/features/coupons/scratch-host';
import { staffApi, userApi } from '@/lib/api';
import { useTrackNavigation } from '@/lib/nav-history';
import { makeQueryClient } from '@/lib/query';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  const { theme } = useTheme();
  useTrackNavigation();

  useEffect(() => {
    // Get access tokens from the refresh cookies, if this browser has a session.
    void userApi.session.restore();
    void staffApi.session.restore();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LoginGateProvider>{children}</LoginGateProvider>
      <CaptchaHost />
      <ScratchHost />
      <NativeAppBridge />
      {/* Bottom, above the phone nav: at the top toasts covered the location bar (UX P2-10). */}
      <Toaster
        position="bottom-center"
        offset={{ bottom: 88 }}
        mobileOffset={{ bottom: 'calc(80px + env(safe-area-inset-bottom))' }}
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
