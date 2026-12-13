'use client';

import { useTheme } from '@adsapp/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { CaptchaHost } from '@/components/captcha-host';
import { NativeAppBridge } from '@/components/native-app-bridge';
import { LoginGateProvider } from '@/features/auth/login-gate';
import { ScratchHost } from '@/features/coupons/scratch-host';
import { staffApi, userApi } from '@/lib/api';
import { makeQueryClient } from '@/lib/query';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  const { theme } = useTheme();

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
      <Toaster position="bottom-center" offset={{ bottom: 88 }} mobileOffset={{ bottom: 'calc(80px + env(safe-area-inset-bottom))' }} richColors closeButton theme={theme} />
    </QueryClientProvider>
  );
}
