'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { LoginGateProvider } from '@/features/auth/login-gate';
import { staffApi, userApi } from '@/lib/api';
import { makeQueryClient } from '@/lib/query';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);

  useEffect(() => {
    // Get access tokens from the refresh cookies, if this browser has a session.
    void userApi.session.restore();
    void staffApi.session.restore();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LoginGateProvider>{children}</LoginGateProvider>
      <Toaster position="top-center" richColors closeButton />
    </QueryClientProvider>
  );
}
