'use client';

import { useTheme } from '@adsapp/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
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
      <Toaster position="top-center" richColors closeButton theme={theme} />
    </QueryClientProvider>
  );
}
